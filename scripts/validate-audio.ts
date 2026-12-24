import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const audioPath = args.find((a) => !a.startsWith('--'));
if (!audioPath || !fs.existsSync(audioPath)) {
  console.error('[validate-audio] Usage: npx tsx scripts/validate-audio.ts <audio.wav> [--strict]');
  process.exit(1);
}

const probe = spawnSync(
  'ffprobe',
  ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=codec_name,sample_rate,channels,duration', '-of', 'json', audioPath],
  { encoding: 'utf8' }
);
if (probe.status !== 0) {
  console.error('[validate-audio] ffprobe failed:', probe.stderr);
  process.exit(1);
}

const info = JSON.parse(probe.stdout) as {
  streams?: Array<{ codec_name?: string; sample_rate?: string; channels?: number; duration?: string }>;
};
const stream = info.streams?.[0];
if (!stream) {
  console.error('[validate-audio] ERROR: No audio stream found.');
  process.exit(1);
}

const ebu = spawnSync(
  'ffmpeg',
  ['-i', audioPath, '-af', 'ebur128=peak=true', '-f', 'null', '-'],
  { encoding: 'utf8' }
);
const log = ebu.stderr || '';
const integratedMatches = [...log.matchAll(/I:\s*(-?[\d.]+)\s*LUFS/g)];
const integratedLufs = integratedMatches.length > 0 ? parseFloat(integratedMatches[integratedMatches.length - 1][1]) : NaN;
const peakMatch = log.match(/Peak:\s*(-?[\d.]+)\s*dBFS/);
const truePeak = peakMatch ? parseFloat(peakMatch[1]) : NaN;

const astats = spawnSync(
  'ffmpeg',
  ['-i', audioPath, '-af', 'astats=metadata=0:reset=0', '-f', 'null', '-'],
  { encoding: 'utf8' }
);
const clipMatch = (astats.stderr || '').match(/Number of samples clipped:\s*(\d+)/i);
const clippedSamples = clipMatch ? parseInt(clipMatch[1], 10) : 0;

console.log(
  JSON.stringify(
    {
      file: audioPath,
      codec: stream.codec_name,
      sampleRate: stream.sample_rate ? Number(stream.sample_rate) : null,
      channels: stream.channels ?? null,
      durationSec: stream.duration ? Number(stream.duration) : null,
      integratedLufs: Number.isFinite(integratedLufs) ? integratedLufs : null,
      truePeakDbfs: Number.isFinite(truePeak) ? truePeak : null,
      clippedSamples,
    },
    null,
    2
  )
);

const issues: string[] = [];
if (Number.isFinite(integratedLufs) && (integratedLufs < -17.5 || integratedLufs > -12.5)) {
  issues.push(`Integrated loudness (${integratedLufs.toFixed(1)} LUFS) outside mobile Shorts target (-14 to -16 LUFS).`);
}
if (Number.isFinite(truePeak) && truePeak > -1.0) {
  issues.push(`True peak (${truePeak.toFixed(1)} dBFS) exceeds -1.0 dBTP headroom ceiling.`);
}
if (clippedSamples > 0) {
  issues.push(`Detected ${clippedSamples} clipped audio sample(s).`);
}

if (issues.length > 0) {
  for (const w of issues) console.warn(`[validate-audio] ${strict ? 'ERROR' : 'WARN'}: ${w}`);
  if (strict) process.exit(1);
} else {
  console.log('[validate-audio] OK: Loudness, peak, and clipping checks passed.');
}
