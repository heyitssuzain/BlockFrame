import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const reportFlagIdx = args.indexOf('--report');
let reportPath: string | undefined;
if (reportFlagIdx !== -1) {
  reportPath = args[reportFlagIdx + 1];
  args.splice(reportFlagIdx, 2);
}

const videoPath = args[0];
const expectedRes = args[1]; // optional e.g. 1080x1920
const expectedFps = args[2] ? Number(args[2]) : undefined;

if (!videoPath || !fs.existsSync(videoPath)) {
  console.error('[validate-render] Usage: npx tsx scripts/validate-render.ts <video.mp4> [WxH] [fps] [--report out.json]');
  process.exit(1);
}

const result = spawnSync(
  'ffprobe',
  ['-v', 'quiet', '-print_format', 'json', '-show_format', '-show_streams', videoPath],
  { encoding: 'utf8' }
);
if (result.status !== 0) {
  console.error('[validate-render] ffprobe error:', result.stderr);
  process.exit(1);
}

const info = JSON.parse(result.stdout) as {
  format: { duration?: string; size?: string; format_name?: string };
  streams: Array<{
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

const video = info.streams.find((s) => s.codec_type === 'video');
const audio = info.streams.find((s) => s.codec_type === 'audio');
const errors: string[] = [];
const warnings: string[] = [];

const durationSec = Number(info.format.duration ?? 0);
const sizeBytes = Number(info.format.size ?? 0);
if (sizeBytes <= 0) errors.push('Output file is empty.');
if (!Number.isFinite(durationSec) || durationSec <= 0) errors.push('Output video duration must be > 0s.');

if (!video) errors.push('Missing video stream.');
if (!audio) errors.push('Missing audio stream.');
if (video?.codec_name && video.codec_name !== 'h264') {
  warnings.push(`Video codec is ${video.codec_name}; h264 is recommended for broad compatibility.`);
}
if (video?.pix_fmt && video.pix_fmt !== 'yuv420p') {
  errors.push(`Pixel format is ${video.pix_fmt}; expected yuv420p for universal playback.`);
}
if (expectedRes && video) {
  const actualRes = `${video.width}x${video.height}`;
  if (actualRes !== expectedRes) {
    errors.push(`Resolution mismatch: got ${actualRes}, expected ${expectedRes}.`);
  }
}
if (expectedFps && video?.r_frame_rate) {
  const [n, d] = video.r_frame_rate.split('/').map(Number);
  const actualFps = d ? n / d : n;
  if (Math.abs(actualFps - expectedFps) > 0.5) {
    errors.push(`FPS mismatch: got ${actualFps.toFixed(2)}, expected ${expectedFps}.`);
  }
}
if (audio?.sample_rate && audio.sample_rate !== '48000') {
  errors.push(`Audio sample rate is ${audio.sample_rate} Hz; expected 48000 Hz.`);
}

// Black-frame detection
const blackScan = spawnSync(
  'ffmpeg',
  ['-i', videoPath, '-vf', 'blackdetect=d=0.1:pix_th=0.04', '-an', '-f', 'null', '-'],
  { encoding: 'utf8' }
);
const blackHits = (blackScan.stderr || '').match(/black_start:[^\r\n]+/g) ?? [];
if (blackHits.length > 0) {
  warnings.push(`Detected ${blackHits.length} potential black-frame interval(s).`);
}

const report = {
  file: videoPath,
  passed: errors.length === 0,
  durationSec,
  sizeBytes,
  video,
  audio,
  blackFrameIntervals: blackHits,
  warnings,
  errors,
  checkedAt: new Date().toISOString(),
};

console.log(JSON.stringify(report, null, 2));

if (reportPath) {
  fs.mkdirSync(path.dirname(path.resolve(reportPath)), { recursive: true });
  fs.writeFileSync(path.resolve(reportPath), JSON.stringify(report, null, 2), 'utf8');
}

if (errors.length > 0) {
  for (const e of errors) console.error(`[validate-render] ERROR: ${e}`);
  process.exit(1);
}

console.log('[validate-render] OK: Render passed metadata verification.');
