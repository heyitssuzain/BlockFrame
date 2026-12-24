import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir } from '../../core/paths.js';
import type { ValidationIssue, ValidationResult } from '../../core/types.js';

/**
 * Audio & Sound Design Engine.
 * Includes original procedural foley/music WAV synthesis (100% original/royalty-free),
 * timeline mixing with fades, dialogue ducking, EBU R128 loudness normalization,
 * clipping detection, and missing-audio validation.
 */

const SAMPLE_RATE = 48000;

function writeMonoWav(filePath: string, samples: Float32Array): void {
  ensureDir(path.dirname(path.resolve(filePath)));
  const dataBytes = samples.length * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(SAMPLE_RATE, 24);
  buf.writeUInt32LE(SAMPLE_RATE * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buf.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  fs.writeFileSync(filePath, buf);
}

export type FoleyKind =
  | 'locker_rattle'
  | 'locker_creak'
  | 'pencil_roll'
  | 'comedy_sting'
  | 'soft_chime'
  | 'footstep_tile'
  | 'tension_ping'
  | 'ambient_hallway'
  | 'mystery_music_bed';

export function synthesizeProceduralAudio(kind: FoleyKind, outWavPath: string, durationSec?: number): string {
  let dur = durationSec;
  if (!dur) {
    dur = kind === 'ambient_hallway' || kind === 'mystery_music_bed' ? 10 : kind === 'comedy_sting' ? 0.9 : 0.7;
  }
  const n = Math.max(1, Math.round(dur * SAMPLE_RATE));
  const out = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const u = i / n;
    let s = 0;

    switch (kind) {
      case 'locker_rattle': {
        const env = Math.exp(-t * 8) * (0.5 + 0.5 * Math.sin(t * 2 * Math.PI * 16));
        s = (Math.sin(t * 2 * Math.PI * 145) + 0.5 * Math.sin(t * 2 * Math.PI * 310)) * env * 0.4;
        break;
      }
      case 'locker_creak': {
        const freq = 260 + Math.sin(t * 14) * 55;
        const env = Math.sin(Math.min(1, u) * Math.PI);
        s = (Math.sin(t * 2 * Math.PI * freq) * 0.5 + Math.sin(t * 2 * Math.PI * freq * 1.98) * 0.2) * env * 0.28;
        break;
      }
      case 'pencil_roll': {
        const taps = Math.pow(Math.abs(Math.sin(t * Math.PI * 9)), 6);
        s = Math.sin(t * 2 * Math.PI * (680 + t * 120)) * taps * (1 - u * 0.4) * 0.25;
        break;
      }
      case 'comedy_sting': {
        const env = Math.exp(-t * 4.5);
        s =
          (Math.sin(t * 2 * Math.PI * 330) * 0.4 +
            Math.sin(t * 2 * Math.PI * 493.88) * 0.3 +
            Math.sin(t * 2 * Math.PI * 622.25) * 0.25) *
          env *
          0.45;
        break;
      }
      case 'soft_chime': {
        const env = Math.exp(-t * 3.2) * Math.min(1, t * 40);
        s = (Math.sin(t * 2 * Math.PI * 523.25) * 0.5 + Math.sin(t * 2 * Math.PI * 783.99) * 0.3) * env * 0.4;
        break;
      }
      case 'footstep_tile': {
        const env = Math.exp(-t * 35);
        s = (Math.sin(t * 2 * Math.PI * 120) + Math.sin(t * 2 * Math.PI * 410) * 0.4) * env * 0.35;
        break;
      }
      case 'tension_ping': {
        const env = Math.exp(-t * 5.0) * Math.min(1, t * 60);
        s = Math.sin(t * 2 * Math.PI * 880) * env * 0.3;
        break;
      }
      case 'ambient_hallway': {
        // Subtle HVAC hum
        const env = Math.min(1, t / 0.3) * Math.min(1, (dur - t) / 0.3);
        s = (Math.sin(t * 2 * Math.PI * 60) * 0.4 + Math.sin(t * 2 * Math.PI * 120) * 0.25) * env * 0.08;
        break;
      }
      case 'mystery_music_bed': {
        // Original gentle plucking minor arpeggio bed
        const notes = [220, 261.63, 329.63, 293.66];
        const beatSec = 0.55;
        const beatIdx = Math.floor(t / beatSec) % notes.length;
        const localT = t % beatSec;
        const freq = notes[beatIdx];
        const env = Math.exp(-localT * 4.5) * Math.min(1, localT * 50);
        const pad = Math.sin(t * 2 * Math.PI * 110) * 0.14;
        const masterFade = Math.min(1, t / 0.4) * Math.min(1, (dur - t) / 0.6);
        s = ((Math.sin(t * 2 * Math.PI * freq) * 0.5 + Math.sin(t * 2 * Math.PI * freq * 2) * 0.15) * env + pad) * masterFade * 0.28;
        break;
      }
    }
    out[i] = s;
  }

  writeMonoWav(outWavPath, out);
  return outWavPath;
}

export interface AudioMixTrack {
  id: string;
  filePath: string;
  startSec: number;
  gainDb: number;
  role: 'speech' | 'sfx' | 'ambience' | 'music';
  fadeInSec?: number;
  fadeOutSec?: number;
}

export interface AudioMixReport {
  outputWavPath: string;
  durationSec: number;
  sampleRate: number;
  channels: number;
  integratedLufs: number | null;
  truePeakDbfs: number | null;
  clippedSamples: number;
}

export function mixAudioTimeline(
  tracks: AudioMixTrack[],
  totalDurationSec: number,
  outputWavPath: string,
  opts?: { duckUnderSpeech?: boolean; targetLufs?: number; truePeakDbtp?: number }
): AudioMixReport {
  ensureDir(path.dirname(path.resolve(outputWavPath)));
  const missing = tracks.filter((tr) => !fs.existsSync(tr.filePath));
  if (missing.length > 0) {
    throw new Error(`Missing audio track file(s): ${missing.map((m) => m.filePath).join(', ')}`);
  }

  // If no tracks, generate silent stereo master of totalDurationSec
  if (tracks.length === 0) {
    const res = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-f', 'lavfi',
        '-i', `anullsrc=r=${SAMPLE_RATE}:cl=stereo`,
        '-t', totalDurationSec.toFixed(3),
        '-c:a', 'pcm_s16le',
        outputWavPath,
      ],
      { encoding: 'utf8' }
    );
    if (res.status !== 0) throw new Error(`FFmpeg silent master failed: ${res.stderr}`);
    return {
      outputWavPath,
      durationSec: totalDurationSec,
      sampleRate: SAMPLE_RATE,
      channels: 2,
      integratedLufs: null,
      truePeakDbfs: null,
      clippedSamples: 0,
    };
  }

  const inputs: string[] = [];
  const filterParts: string[] = [];
  const speechLabels: string[] = [];
  const bedLabels: string[] = [];

  // Base silent canvas guarantees exact totalDurationSec
  inputs.push('-f', 'lavfi', '-i', `anullsrc=r=${SAMPLE_RATE}:cl=stereo`);
  filterParts.push(`[0:a]atrim=0:${totalDurationSec.toFixed(3)},asetpts=PTS-STARTPTS[base]`);

  tracks.forEach((tr, idx) => {
    const inIdx = idx + 1;
    inputs.push('-i', tr.filePath);
    const delayMs = Math.max(0, Math.round(tr.startSec * 1000));
    const gain = Math.pow(10, tr.gainDb / 20).toFixed(4);
    const label = `tr${idx}`;
    const chain = [
      `aformat=sample_rates=${SAMPLE_RATE}:channel_layouts=stereo`,
      `volume=${gain}`,
      tr.fadeInSec ? `afade=t=in:st=0:d=${tr.fadeInSec.toFixed(3)}` : '',
      delayMs > 0 ? `adelay=${delayMs}|${delayMs}` : '',
      `apad=whole_dur=${totalDurationSec.toFixed(3)}`,
      `atrim=0:${totalDurationSec.toFixed(3)}`,
    ]
      .filter(Boolean)
      .join(',');
    filterParts.push(`[${inIdx}:a]${chain}[${label}]`);
    if (tr.role === 'speech') speechLabels.push(`[${label}]`);
    else bedLabels.push(`[${label}]`);
  });

  const duck = opts?.duckUnderSpeech !== false && speechLabels.length > 0 && bedLabels.length > 0;
  const targetLufs = opts?.targetLufs ?? -15;
  const targetTp = opts?.truePeakDbtp ?? -1.0;

  if (duck) {
    filterParts.push(`${speechLabels.join('')}amix=inputs=${speechLabels.length}:normalize=0[speech_mix]`);
    filterParts.push(`[base]${bedLabels.join('')}amix=inputs=${bedLabels.length + 1}:normalize=0[bed_mix]`);
    filterParts.push(
      `[bed_mix][speech_mix]sidechaincompress=threshold=0.025:ratio=6:attack=40:release=320[bed_ducked]`
    );
    filterParts.push(
      `[speech_mix][bed_ducked]amix=inputs=2:normalize=0,loudnorm=I=${targetLufs}:TP=${targetTp}:LRA=9[out]`
    );
  } else {
    const allLabels = ['[base]', ...speechLabels, ...bedLabels];
    filterParts.push(
      `${allLabels.join('')}amix=inputs=${allLabels.length}:normalize=0,loudnorm=I=${targetLufs}:TP=${targetTp}:LRA=9[out]`
    );
  }

  const res = spawnSync(
    'ffmpeg',
    [
      '-y',
      ...inputs,
      '-filter_complex', filterParts.join(';'),
      '-map', '[out]',
      '-t', totalDurationSec.toFixed(3),
      '-ar', String(SAMPLE_RATE),
      '-ac', '2',
      '-c:a', 'pcm_s16le',
      outputWavPath,
    ],
    { encoding: 'utf8' }
  );

  if (res.status !== 0) {
    throw new Error(`FFmpeg audio mix failed: ${res.stderr}`);
  }

  return analyzeAudioFile(outputWavPath);
}

export function analyzeAudioFile(audioPath: string): AudioMixReport {
  const ebu = spawnSync('ffmpeg', ['-i', audioPath, '-af', 'ebur128=peak=true', '-f', 'null', '-'], {
    encoding: 'utf8',
  });
  const log = ebu.stderr || '';
  const iMatches = [...log.matchAll(/I:\s*(-?[\d.]+)\s*LUFS/g)];
  const integratedLufs = iMatches.length > 0 ? parseFloat(iMatches[iMatches.length - 1][1]) : null;
  const peakMatch = log.match(/Peak:\s*(-?[\d.]+)\s*dBFS/);
  const truePeakDbfs = peakMatch ? parseFloat(peakMatch[1]) : null;

  const astats = spawnSync('ffmpeg', ['-i', audioPath, '-af', 'astats=metadata=0:reset=0', '-f', 'null', '-'], {
    encoding: 'utf8',
  });
  const clipMatch = (astats.stderr || '').match(/Number of samples clipped:\s*(\d+)/i);
  const clippedSamples = clipMatch ? parseInt(clipMatch[1], 10) : 0;

  const probe = spawnSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=sample_rate,channels,duration', '-of', 'json', audioPath],
    { encoding: 'utf8' }
  );
  const info = JSON.parse(probe.stdout || '{}') as {
    streams?: Array<{ sample_rate?: string; channels?: number; duration?: string }>;
  };
  const s = info.streams?.[0];

  return {
    outputWavPath: audioPath,
    durationSec: s?.duration ? Number(s.duration) : 0,
    sampleRate: s?.sample_rate ? Number(s.sample_rate) : SAMPLE_RATE,
    channels: s?.channels ?? 2,
    integratedLufs: integratedLufs !== null && Number.isFinite(integratedLufs) ? integratedLufs : null,
    truePeakDbfs: truePeakDbfs !== null && Number.isFinite(truePeakDbfs) ? truePeakDbfs : null,
    clippedSamples,
  };
}

export function validateAudioTracks(tracks: AudioMixTrack[]): ValidationResult {
  const issues: ValidationIssue[] = [];
  for (const tr of tracks) {
    if (!fs.existsSync(tr.filePath)) {
      issues.push({
        severity: 'error',
        code: 'MISSING_AUDIO_FILE',
        message: `Audio track "${tr.id}" file not found: ${tr.filePath}`,
      });
    }
    if (tr.startSec < 0) {
      issues.push({
        severity: 'error',
        code: 'NEGATIVE_AUDIO_START',
        message: `Audio track "${tr.id}" has negative startSec ${tr.startSec}.`,
      });
    }
  }
  return { valid: !issues.some((i) => i.severity === 'error'), issues };
}
