import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const videoPath = process.argv[2];
const outPath = process.argv[3] ?? 'reports/contact-sheet.png';
const tileCols = Number(process.argv[4] ?? 4);
const tileRows = Number(process.argv[5] ?? 4);

if (!videoPath || !fs.existsSync(videoPath)) {
  console.error('[contact-sheet] Usage: npx tsx scripts/generate-contact-sheet.ts <video.mp4> [out.png] [cols] [rows]');
  process.exit(1);
}

fs.mkdirSync(path.dirname(path.resolve(outPath)), { recursive: true });

// Probe duration first
const probe = spawnSync(
  'ffprobe',
  ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', videoPath],
  { encoding: 'utf8' }
);
if (probe.status !== 0) {
  console.error('[contact-sheet] ffprobe failed:', probe.stderr);
  process.exit(1);
}

const duration = Math.max(1, parseFloat(probe.stdout.trim()) || 1);
const totalTiles = tileCols * tileRows;
const sampleFps = Math.max(0.2, totalTiles / duration);

const sheet = spawnSync(
  'ffmpeg',
  [
    '-y',
    '-i', videoPath,
    '-vf', `fps=${sampleFps.toFixed(4)},scale=270:-1,tile=${tileCols}x${tileRows}:padding=6:margin=6:color=#0f1218`,
    '-frames:v', '1',
    outPath,
  ],
  { encoding: 'utf8' }
);
if (sheet.status !== 0) {
  console.error('[contact-sheet] ffmpeg sheet failed:', sheet.stderr);
  process.exit(1);
}

// Run black-frame scan
const blackScan = spawnSync(
  'ffmpeg',
  ['-i', videoPath, '-vf', 'blackdetect=d=0.1:pix_th=0.04', '-an', '-f', 'null', '-'],
  { encoding: 'utf8' }
);
const blackHits = (blackScan.stderr || '').match(/black_start:[^\r\n]+/g) ?? [];

console.log(`[contact-sheet] Created ${outPath} (${tileCols}x${tileRows}, ${duration.toFixed(2)}s video)`);
if (blackHits.length > 0) {
  console.warn(`[contact-sheet] WARN: Detected ${blackHits.length} potential black-frame interval(s):`);
  for (const hit of blackHits) console.warn('  ' + hit);
} else {
  console.log('[contact-sheet] Black-frame scan: 0 issues detected.');
}
