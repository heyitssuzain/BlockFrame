import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  applyPronunciationDictionary,
  LocalGuideTtsAdapter,
  synthesizeWithCache,
} from '../src/engine/voiceover/voiceoverEngine.js';
import { mixAudioTimeline, synthesizeProceduralAudio } from '../src/engine/audio/audioEngine.js';
import {
  buildSubtitleCues,
  exportSrt,
  exportVtt,
  validateSubtitles,
} from '../src/engine/subtitles/subtitleEngine.js';

describe('Voiceover, Audio & Subtitle Engines', () => {
  it('applies pronunciation dictionary and caches local-guide WAVs', async () => {
    expect(applyPronunciationDictionary('Welcome to Oakbrick.', { Oakbrick: 'OHK-brik' })).toBe('Welcome to OHK-brik.');
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bf-tts-'));
    try {
      const adapter = new LocalGuideTtsAdapter();
      const out = path.join(tmpDir, 'VO_01.wav');
      const cache = path.join(tmpDir, 'cache');
      const first = await synthesizeWithCache(adapter, {
        lineId: 'VO_01', speakerId: 'narrator', text: 'Locker fourteen opened again.',
        voiceProfile: { speakerId: 'narrator', providerVoiceId: 'default' },
        outputWavPath: out, cacheDir: cache,
      });
      const second = await synthesizeWithCache(adapter, {
        lineId: 'VO_01', speakerId: 'narrator', text: 'Locker fourteen opened again.',
        voiceProfile: { speakerId: 'narrator', providerVoiceId: 'default' },
        outputWavPath: out, cacheDir: cache,
      });
      expect(first.isPlaceholder).toBe(true);
      expect(first.cached).toBe(false);
      expect(second.cached).toBe(true);
      expect(fs.existsSync(out)).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('synthesizes procedural foley/music WAVs and mixes with FFmpeg ducking', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bf-audio-'));
    try {
      const bed = synthesizeProceduralAudio('mystery_music_bed', path.join(tmpDir, 'bed.wav'), 3.0);
      const sfx = synthesizeProceduralAudio('comedy_sting', path.join(tmpDir, 'sting.wav'));
      const master = path.join(tmpDir, 'master.wav');
      const report = mixAudioTimeline(
        [
          { id: 'bed', filePath: bed, startSec: 0, gainDb: -10, role: 'music' },
          { id: 'sting', filePath: sfx, startSec: 0.8, gainDb: -4, role: 'sfx' },
        ],
        3.0,
        master,
        { duckUnderSpeech: false, targetLufs: -15 }
      );
      expect(fs.existsSync(master)).toBe(true);
      expect(report.sampleRate).toBe(48000);
      expect(report.durationSec).toBeCloseTo(3.0, 1);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('generates valid SRT/WebVTT with word-level timing and detects overlaps', () => {
    const cues = buildSubtitleCues([
      { startSec: 0.2, endSec: 2.0, speaker: 'Narrator', text: 'Locker fourteen rattled again.', isNarration: true },
      { startSec: 2.2, endSec: 4.0, speaker: 'Maya', text: 'Wait did you hear that?', isNarration: false },
    ]);
    expect(cues[0].words?.length).toBeGreaterThan(0);
    expect(validateSubtitles(cues, 5).valid).toBe(true);

    const srt = exportSrt(cues);
    const vtt = exportVtt(cues);
    expect(srt).toContain('00:00:00,200 --> 00:00:02,000');
    expect(vtt).toContain('WEBVTT');
    expect(vtt).toContain('<v Maya>');

    const overlapping = buildSubtitleCues([
      { startSec: 0, endSec: 2.5, text: 'First' },
      { startSec: 2.0, endSec: 4.0, text: 'Second' },
    ]);
    expect(validateSubtitles(overlapping).valid).toBe(false);
  });
});
