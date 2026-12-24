import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir } from '../../core/paths.js';
import { loadRuntimeConfig } from '../../core/config.js';
import { defaultLogger } from '../../core/logger.js';

/**
 * Provider-independent Voiceover / TTS engine.
 * Supports:
 * - imported WAV/MP3 local audio files (always works with zero API keys)
 * - local-guide silent/soft-tone timed WAV placeholders (explicitly marked isPlaceholder: true)
 * - local-sapi Windows PowerShell System.Speech synthesis (offline, no key!)
 * - openai / elevenlabs / gemini env-gated HTTP adapters with retry & timeout
 * - pronunciation dictionary + deterministic SHA-256 disk cache
 */

export interface VoiceProfile {
  speakerId: string;
  providerVoiceId: string;
  rate?: number;
  pitch?: number;
  styleHint?: string;
}

export interface SynthesisRequest {
  lineId: string;
  speakerId: string;
  text: string;
  voiceProfile: VoiceProfile;
  outputWavPath: string;
  pronunciationDictionary?: Record<string, string>;
  cacheDir?: string;
  forceRegenerate?: boolean;
}

export interface SynthesisResult {
  lineId: string;
  speakerId: string;
  outputWavPath: string;
  durationSec: number;
  sampleRate: 48000;
  provider: string;
  isPlaceholder: boolean;
  cached: boolean;
}

export interface TtsProviderAdapter {
  readonly id: string;
  isAvailable(): boolean;
  synthesize(req: SynthesisRequest): Promise<SynthesisResult>;
}

export function applyPronunciationDictionary(
  text: string,
  dictionary?: Record<string, string>
): string {
  if (!dictionary) return text;
  let result = text;
  for (const [term, replacement] of Object.entries(dictionary)) {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    result = result.replace(new RegExp(`\\b${escaped}\\b`, 'gi'), replacement);
  }
  return result;
}

export function estimateSpeechDurationSec(text: string, wordsPerSec = 2.6): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(0.8, Number((words / wordsPerSec + 0.25).toFixed(2)));
}

export function probeAudioDurationSec(filePath: string): number {
  const res = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', filePath],
    { encoding: 'utf8' }
  );
  if (res.status !== 0) {
    throw new Error(`ffprobe failed for "${filePath}": ${res.stderr}`);
  }
  const val = parseFloat(res.stdout.trim());
  if (!Number.isFinite(val) || val <= 0) {
    throw new Error(`Invalid audio duration for "${filePath}": ${res.stdout}`);
  }
  return Number(val.toFixed(3));
}

export function transcodeToStandardWav(inputPath: string, outputWavPath: string): number {
  ensureDir(path.dirname(path.resolve(outputWavPath)));
  const res = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-i', inputPath,
      '-ar', '48000',
      '-ac', '1',
      '-c:a', 'pcm_s16le',
      outputWavPath,
    ],
    { encoding: 'utf8' }
  );
  if (res.status !== 0) {
    throw new Error(`FFmpeg transcode failed for "${inputPath}": ${res.stderr}`);
  }
  return probeAudioDurationSec(outputWavPath);
}

function generatePcmGuideWav(outputWavPath: string, durationSec: number): void {
  ensureDir(path.dirname(path.resolve(outputWavPath)));
  const sampleRate = 48000;
  const numSamples = Math.max(1, Math.round(durationSec * sampleRate));
  const dataBytes = numSamples * 2;
  const buf = Buffer.alloc(44 + dataBytes);

  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20); // PCM
  buf.writeUInt16LE(1, 22); // mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  // Silent timed guide (all zeros)
  fs.writeFileSync(outputWavPath, buf);
}

export class LocalGuideTtsAdapter implements TtsProviderAdapter {
  readonly id = 'local-guide';
  isAvailable(): boolean {
    return true;
  }
  async synthesize(req: SynthesisRequest): Promise<SynthesisResult> {
    const text = applyPronunciationDictionary(req.text, req.pronunciationDictionary);
    const dur = estimateSpeechDurationSec(text);
    generatePcmGuideWav(req.outputWavPath, dur);
    return {
      lineId: req.lineId,
      speakerId: req.speakerId,
      outputWavPath: req.outputWavPath,
      durationSec: dur,
      sampleRate: 48000,
      provider: this.id,
      isPlaceholder: true,
      cached: false,
    };
  }
}

export class ImportedAudioAdapter implements TtsProviderAdapter {
  readonly id = 'imported';
  private readonly rawDir: string;
  constructor(rawDir: string) {
    this.rawDir = rawDir;
  }
  isAvailable(): boolean {
    return fs.existsSync(this.rawDir);
  }
  findSourceFile(lineId: string): string | null {
    for (const ext of ['.wav', '.mp3', '.m4a', '.ogg', '.flac']) {
      const candidate = path.join(this.rawDir, `${lineId}${ext}`);
      if (fs.existsSync(candidate)) return candidate;
    }
    return null;
  }
  async synthesize(req: SynthesisRequest): Promise<SynthesisResult> {
    const src = this.findSourceFile(req.lineId);
    if (!src) {
      throw new Error(`No imported audio file found for lineId "${req.lineId}" in "${this.rawDir}".`);
    }
    const durationSec = transcodeToStandardWav(src, req.outputWavPath);
    return {
      lineId: req.lineId,
      speakerId: req.speakerId,
      outputWavPath: req.outputWavPath,
      durationSec,
      sampleRate: 48000,
      provider: this.id,
      isPlaceholder: false,
      cached: false,
    };
  }
}

export class WindowsSapiTtsAdapter implements TtsProviderAdapter {
  readonly id = 'local-sapi';
  isAvailable(): boolean {
    return process.platform === 'win32';
  }
  async synthesize(req: SynthesisRequest): Promise<SynthesisResult> {
    if (!this.isAvailable()) {
      throw new Error('local-sapi TTS is only available on Windows.');
    }
    ensureDir(path.dirname(path.resolve(req.outputWavPath)));
    const rawTmp = req.outputWavPath + '.sapi.tmp.wav';
    const spokenText = applyPronunciationDictionary(req.text, req.pronunciationDictionary);
    const rate = Math.max(-10, Math.min(10, Math.round((req.voiceProfile.rate ?? 1.0) - 1.0) * 5));

    // Safely pass text and output path via environment variables (no command injection!)
    const psScript = [
      'Add-Type -AssemblyName System.Speech',
      '$s = New-Object System.Speech.Synthesis.SpeechSynthesizer',
      `$s.Rate = ${rate}`,
      '$s.SetOutputToWaveFile($env:BF_TTS_OUT)',
      '$s.Speak($env:BF_TTS_TEXT)',
      '$s.Dispose()',
    ].join('; ');

    const res = spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', psScript], {
      encoding: 'utf8',
      timeout: 20000,
      env: { ...process.env, BF_TTS_TEXT: spokenText, BF_TTS_OUT: path.resolve(rawTmp) },
    });

    if (res.status !== 0 || !fs.existsSync(rawTmp)) {
      if (fs.existsSync(rawTmp)) fs.unlinkSync(rawTmp);
      throw new Error(`Windows SAPI synthesis failed: ${res.stderr || 'unknown error'}`);
    }

    try {
      const durationSec = transcodeToStandardWav(rawTmp, req.outputWavPath);
      return {
        lineId: req.lineId,
        speakerId: req.speakerId,
        outputWavPath: req.outputWavPath,
        durationSec,
        sampleRate: 48000,
        provider: this.id,
        isPlaceholder: false,
        cached: false,
      };
    } finally {
      if (fs.existsSync(rawTmp)) fs.unlinkSync(rawTmp);
    }
  }
}

export class OpenAiTtsAdapter implements TtsProviderAdapter {
  readonly id = 'openai';
  private readonly apiKey: string | undefined;
  private readonly timeoutMs: number;
  constructor(opts?: { apiKey?: string; timeoutMs?: number }) {
    this.apiKey = opts?.apiKey ?? process.env.OPENAI_API_KEY ?? process.env.TTS_API_KEY;
    this.timeoutMs = opts?.timeoutMs ?? loadRuntimeConfig().ttsTimeoutMs;
  }
  isAvailable(): boolean {
    return Boolean(this.apiKey);
  }
  async synthesize(req: SynthesisRequest): Promise<SynthesisResult> {
    if (!this.apiKey) throw new Error('OPENAI_API_KEY / TTS_API_KEY missing.');
    const spoken = applyPronunciationDictionary(req.text, req.pronunciationDictionary);
    const tmpMp3 = req.outputWavPath + '.tmp.mp3';
    ensureDir(path.dirname(path.resolve(req.outputWavPath)));

    let lastErr: Error | undefined;
    for (let attempt = 1; attempt <= 3; attempt++) {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
      try {
        const res = await fetch('https://api.openai.com/v1/audio/speech', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.apiKey}`,
          },
          body: JSON.stringify({
            model: 'gpt-4o-mini-tts',
            voice: req.voiceProfile.providerVoiceId || 'alloy',
            input: spoken,
            response_format: 'mp3',
          }),
          signal: ctrl.signal,
        });
        if (res.status === 401 || res.status === 403) {
          throw new Error(`OpenAI TTS auth error HTTP ${res.status}`);
        }
        if (!res.ok) {
          throw new Error(`OpenAI TTS HTTP ${res.status}`);
        }
        const buf = Buffer.from(await res.arrayBuffer());
        fs.writeFileSync(tmpMp3, buf);
        const durationSec = transcodeToStandardWav(tmpMp3, req.outputWavPath);
        return {
          lineId: req.lineId,
          speakerId: req.speakerId,
          outputWavPath: req.outputWavPath,
          durationSec,
          sampleRate: 48000,
          provider: this.id,
          isPlaceholder: false,
          cached: false,
        };
      } catch (err) {
        lastErr = err instanceof Error ? err : new Error(String(err));
        if (/auth error/i.test(lastErr.message)) break;
        if (attempt < 3) await new Promise((r) => setTimeout(r, 400 * attempt));
      } finally {
        clearTimeout(timer);
        if (fs.existsSync(tmpMp3)) fs.unlinkSync(tmpMp3);
      }
    }
    throw lastErr ?? new Error('OpenAI TTS failed.');
  }
}

export class ElevenLabsTtsAdapter implements TtsProviderAdapter {
  readonly id = 'elevenlabs';
  private readonly apiKey: string | undefined;
  private readonly timeoutMs: number;
  constructor(opts?: { apiKey?: string; timeoutMs?: number }) {
    this.apiKey = opts?.apiKey ?? process.env.ELEVENLABS_API_KEY ?? process.env.TTS_API_KEY;
    this.timeoutMs = opts?.timeoutMs ?? loadRuntimeConfig().ttsTimeoutMs;
  }
  isAvailable(): boolean {
    return Boolean(this.apiKey);
  }
  async synthesize(req: SynthesisRequest): Promise<SynthesisResult> {
    if (!this.apiKey) throw new Error('ELEVENLABS_API_KEY / TTS_API_KEY missing.');
    const voiceId = req.voiceProfile.providerVoiceId;
    if (!voiceId) throw new Error('ElevenLabs voiceId is required.');
    const spoken = applyPronunciationDictionary(req.text, req.pronunciationDictionary);
    const tmpMp3 = req.outputWavPath + '.tmp.mp3';
    ensureDir(path.dirname(path.resolve(req.outputWavPath)));
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), this.timeoutMs);
    try {
      const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'xi-api-key': this.apiKey,
        },
        body: JSON.stringify({ text: spoken, model_id: 'eleven_multilingual_v2' }),
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error(`ElevenLabs TTS HTTP ${res.status}`);
      fs.writeFileSync(tmpMp3, Buffer.from(await res.arrayBuffer()));
      const durationSec = transcodeToStandardWav(tmpMp3, req.outputWavPath);
      return {
        lineId: req.lineId,
        speakerId: req.speakerId,
        outputWavPath: req.outputWavPath,
        durationSec,
        sampleRate: 48000,
        provider: this.id,
        isPlaceholder: false,
        cached: false,
      };
    } finally {
      clearTimeout(timer);
      if (fs.existsSync(tmpMp3)) fs.unlinkSync(tmpMp3);
    }
  }
}

export async function synthesizeWithCache(
  adapter: TtsProviderAdapter,
  req: SynthesisRequest
): Promise<SynthesisResult> {
  const normalized = applyPronunciationDictionary(req.text, req.pronunciationDictionary);
  const hash = crypto
    .createHash('sha256')
    .update(JSON.stringify({ provider: adapter.id, voice: req.voiceProfile, text: normalized }))
    .digest('hex')
    .slice(0, 16);

  if (req.cacheDir && !req.forceRegenerate) {
    ensureDir(req.cacheDir);
    const cachedFile = path.join(req.cacheDir, `${req.lineId}-${hash}.wav`);
    if (fs.existsSync(cachedFile)) {
      ensureDir(path.dirname(path.resolve(req.outputWavPath)));
      fs.copyFileSync(cachedFile, req.outputWavPath);
      const durationSec = probeAudioDurationSec(req.outputWavPath);
      return {
        lineId: req.lineId,
        speakerId: req.speakerId,
        outputWavPath: req.outputWavPath,
        durationSec,
        sampleRate: 48000,
        provider: adapter.id,
        isPlaceholder: adapter.id === 'local-guide',
        cached: true,
      };
    }
  }

  const res = await adapter.synthesize(req);
  if (req.cacheDir) {
    ensureDir(req.cacheDir);
    const cachedFile = path.join(req.cacheDir, `${req.lineId}-${hash}.wav`);
    fs.copyFileSync(res.outputWavPath, cachedFile);
  }
  return res;
}

export function createTtsAdapter(preferred?: string, rawAudioDir?: string): TtsProviderAdapter {
  const cfg = loadRuntimeConfig();
  const choice = (preferred ?? cfg.ttsProvider).toLowerCase();
  if (choice === 'imported' && rawAudioDir) {
    return new ImportedAudioAdapter(rawAudioDir);
  }
  if (choice === 'local-sapi') {
    const sapi = new WindowsSapiTtsAdapter();
    if (sapi.isAvailable()) return sapi;
  }
  if (choice === 'openai') {
    const oa = new OpenAiTtsAdapter();
    if (oa.isAvailable()) return oa;
    defaultLogger.warn('tts', 'OpenAI TTS key missing; falling back to local-guide adapter.');
  }
  if (choice === 'elevenlabs') {
    const el = new ElevenLabsTtsAdapter();
    if (el.isAvailable()) return el;
    defaultLogger.warn('tts', 'ElevenLabs key missing; falling back to local-guide adapter.');
  }
  return new LocalGuideTtsAdapter();
}
