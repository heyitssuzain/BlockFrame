import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir } from '../../core/paths.js';
import type { QualityTier } from '../../core/types.js';
import { QUALITY_PRESETS, RESOLUTION_PRESETS } from '../../core/types.js';

/**
 * Video Rendering utilities: FFmpeg encoding, resolution parsing,
 * Remotion detection, and MP4 output metadata verification.
 */

export interface RenderDimensions {
  width: number;
  height: number;
  fps: number;
}

export function parseResolution(res: string): { width: number; height: number } {
  if (RESOLUTION_PRESETS[res]) {
    return { width: RESOLUTION_PRESETS[res].width, height: RESOLUTION_PRESETS[res].height };
  }
  const m = res.match(/^(\d+)x(\d+)$/);
  if (!m) {
    throw new Error(`Invalid resolution "${res}". Expected WxH (e.g. 1080x1920) or preset name.`);
  }
  const width = Number(m[1]);
  const height = Number(m[2]);
  if (width < 128 || height < 128 || width > 4096 || height > 4096) {
    throw new Error(`Resolution ${width}x${height} out of supported safe range (128–4096).`);
  }
  return {
    width: width % 2 === 0 ? width : width + 1,
    height: height % 2 === 0 ? height : height + 1,
  };
}

export function isFfmpegAvailable(): boolean {
  const res = spawnSync('ffmpeg', ['-version'], { encoding: 'utf8' });
  return res.status === 0;
}

export function isRemotionInstalled(projectDir: string = process.cwd()): boolean {
  const candidates = [
    path.join(projectDir, 'node_modules', 'remotion', 'package.json'),
    path.join(projectDir, 'node_modules', '@remotion', 'cli', 'package.json'),
  ];
  return candidates.every((c) => fs.existsSync(c));
}

export function encodeImageSequenceToMp4(opts: {
  framesPattern: string;
  audioWavPath: string;
  outputMp4Path: string;
  fps: number;
  quality?: QualityTier;
  width?: number;
  height?: number;
  srtPath?: string;
}): string {
  ensureDir(path.dirname(path.resolve(opts.outputMp4Path)));
  const q = QUALITY_PRESETS[opts.quality ?? 'preview'];

  const args: string[] = [
    '-y',
    '-framerate', String(opts.fps),
    '-i', opts.framesPattern,
    '-i', opts.audioWavPath,
  ];

  const vFilters: string[] = [];
  if (opts.width && opts.height) {
    vFilters.push(`scale=${opts.width}:${opts.height}:flags=lanczos:in_range=full:out_range=tv:out_color_matrix=bt709`);
  }
  vFilters.push('format=yuv420p');
  if (vFilters.length > 0) {
    args.push('-vf', vFilters.join(','));
  }

  args.push(
    '-c:v', 'libx264',
    '-preset', q.preset,
    '-crf', String(q.crf),
    '-profile:v', 'high',
    '-pix_fmt', 'yuv420p',
    '-color_range', 'tv',
    '-colorspace', 'bt709',
    '-color_primaries', 'bt709',
    '-color_trc', 'bt709',
    '-c:a', 'aac',
    '-b:a', q.audioBitrate,
    '-ar', '48000',
    '-ac', '2',
    '-shortest',
    '-movflags', '+faststart',
    opts.outputMp4Path
  );

  const res = spawnSync('ffmpeg', args, { encoding: 'utf8' });
  if (res.status !== 0) {
    throw new Error(`FFmpeg MP4 encoding failed: ${res.stderr}`);
  }
  return opts.outputMp4Path;
}

export interface VideoValidationReport {
  file: string;
  passed: boolean;
  durationSec: number;
  sizeBytes: number;
  video?: {
    codec_name?: string;
    width?: number;
    height?: number;
    pix_fmt?: string;
    r_frame_rate?: string;
  };
  audio?: {
    codec_name?: string;
    sample_rate?: string;
    channels?: number;
  };
  blackFrameIntervals: string[];
  warnings: string[];
  errors: string[];
  checkedAt: string;
}

export function validateRenderedMp4(
  mp4Path: string,
  opts?: { expectedWidth?: number; expectedHeight?: number; expectedFps?: number }
): VideoValidationReport {
  if (!fs.existsSync(mp4Path)) {
    return {
      file: mp4Path,
      passed: false,
      durationSec: 0,
      sizeBytes: 0,
      blackFrameIntervals: [],
      warnings: [],
      errors: [`Output file does not exist: ${mp4Path}`],
      checkedAt: new Date().toISOString(),
    };
  }

  const probe = spawnSync(
    'ffprobe',
    ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', mp4Path],
    { encoding: 'utf8' }
  );
  if (probe.status !== 0) {
    return {
      file: mp4Path,
      passed: false,
      durationSec: 0,
      sizeBytes: fs.statSync(mp4Path).size,
      blackFrameIntervals: [],
      warnings: [],
      errors: [`ffprobe failed: ${probe.stderr}`],
      checkedAt: new Date().toISOString(),
    };
  }

  const info = JSON.parse(probe.stdout) as {
    format?: { duration?: string; size?: string };
    streams?: Array<{
      codec_type?: string;
      codec_name?: string;
      width?: number;
      height?: number;
      pix_fmt?: string;
      r_frame_rate?: string;
      sample_rate?: string;
      channels?: number;
    }>;
  };

  const video = info.streams?.find((s) => s.codec_type === 'video');
  const audio = info.streams?.find((s) => s.codec_type === 'audio');
  const durationSec = Number(info.format?.duration ?? 0);
  const sizeBytes = Number(info.format?.size ?? 0);
  const errors: string[] = [];
  const warnings: string[] = [];

  if (sizeBytes <= 0) errors.push('Output MP4 is empty.');
  if (!Number.isFinite(durationSec) || durationSec <= 0) errors.push('Invalid video duration.');
  if (!video) errors.push('Missing video stream.');
  if (!audio) errors.push('Missing audio stream.');
  if (video?.pix_fmt && video.pix_fmt !== 'yuv420p') {
    errors.push(`Expected pixel format yuv420p, got ${video.pix_fmt}.`);
  }
  if (video?.codec_name && video.codec_name !== 'h264') {
    warnings.push(`Video codec is ${video.codec_name}; h264 recommended.`);
  }
  if (opts?.expectedWidth && opts?.expectedHeight && video) {
    if (video.width !== opts.expectedWidth || video.height !== opts.expectedHeight) {
      errors.push(`Resolution mismatch: got ${video.width}x${video.height}, expected ${opts.expectedWidth}x${opts.expectedHeight}.`);
    }
  }
  if (opts?.expectedFps && video?.r_frame_rate) {
    const [n, d] = video.r_frame_rate.split('/').map(Number);
    const actualFps = d ? n / d : n;
    if (Math.abs(actualFps - opts.expectedFps) > 0.5) {
      errors.push(`FPS mismatch: got ${actualFps.toFixed(2)}, expected ${opts.expectedFps}.`);
    }
  }
  if (audio?.sample_rate && audio.sample_rate !== '48000') {
    errors.push(`Audio sample rate is ${audio.sample_rate} Hz; expected 48000 Hz.`);
  }

  const blackScan = spawnSync(
    'ffmpeg',
    ['-i', mp4Path, '-vf', 'blackdetect=d=0.1:pix_th=0.04', '-an', '-f', 'null', '-'],
    { encoding: 'utf8' }
  );
  const blackFrameIntervals = (blackScan.stderr || '').match(/black_start:[^\r\n]+/g) ?? [];
  if (blackFrameIntervals.length > 0) {
    warnings.push(`Detected ${blackFrameIntervals.length} black-frame interval(s).`);
  }

  return {
    file: mp4Path,
    passed: errors.length === 0,
    durationSec,
    sizeBytes,
    video,
    audio,
    blackFrameIntervals,
    warnings,
    errors,
    checkedAt: new Date().toISOString(),
  };
}
