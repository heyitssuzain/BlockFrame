import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('dist/browser');
fs.mkdirSync(outDir, { recursive: true });

await esbuild.build({
  entryPoints: ['src/preview/browserRenderer.ts'],
  bundle: true,
  format: 'iife',
  platform: 'browser',
  target: ['es2020'],
  outfile: path.join(outDir, 'renderer.js'),
  minify: true,
  sourcemap: false,
  logLevel: 'info',
});

console.log('[bundle-browser] Built dist/browser/renderer.js');
