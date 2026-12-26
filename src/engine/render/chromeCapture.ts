import { spawn, type ChildProcess } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { detectBrowserExecutable } from '../../core/config.js';
import { defaultLogger } from '../../core/logger.js';
import { ensureDir } from '../../core/paths.js';
import type { LoadedProject, QualityTier, SubtitleCue } from '../../core/types.js';
import { QUALITY_PRESETS } from '../../core/types.js';
import { encodeImageSequenceToMp4, parseResolution, validateRenderedMp4, type VideoValidationReport } from './renderEngine.js';

/**
 * Built-in deterministic headless Chrome/Edge WebGL2 frame capture renderer.
 * Uses Node.js built-in WebSocket + CDP (zero Puppeteer/Playwright download required)
 * and encodes the real rendered Three.js frames + mixed audio into H.264/AAC MP4 via FFmpeg.
 */

export interface ChromeRenderOptions {
  loaded: LoadedProject;
  outputMp4Path: string;
  audioWavPath: string;
  subtitles?: SubtitleCue[];
  burnSubtitles?: boolean;
  resolution?: string;
  quality?: QualityTier;
  resume?: boolean;
  keepFrames?: boolean;
  bundlePath?: string;
  maxFrames?: number;
  onProgress?: (frame: number, total: number) => void;
}

export interface ChromeRenderResult {
  outputMp4Path: string;
  framesRendered: number;
  framesSkippedResume: number;
  totalFrames: number;
  width: number;
  height: number;
  fps: number;
  rendererBackend: 'chrome-webgl2-cdp';
  validation: VideoValidationReport;
}

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address();
      if (!addr || typeof addr === 'string') {
        srv.close();
        reject(new Error('Failed to obtain free port.'));
        return;
      }
      const port = addr.port;
      srv.close(() => resolve(port));
    });
    srv.on('error', reject);
  });
}

function buildRenderHtml(width: number, height: number, title: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${title.replace(/[<>&"]/g, '')}</title>
<style>
  html, body { margin: 0; padding: 0; width: ${width}px; height: ${height}px; overflow: hidden; background: #121822; font-family: "Segoe UI", Arial, sans-serif; }
  canvas { display: block; width: ${width}px; height: ${height}px; }
  #subtitle-layer {
    position: fixed;
    left: 8%;
    right: 8%;
    bottom: 9.5%;
    text-align: center;
    pointer-events: none;
    display: none;
  }
  #subtitle-box {
    display: inline-block;
    background: rgba(12, 16, 26, 0.78);
    color: #f7f9fc;
    padding: 0.34em 0.68em;
    border-radius: 0.38em;
    font-size: ${Math.round(Math.min(width, height) * 0.04)}px;
    font-weight: 800;
    line-height: 1.22;
    text-shadow: 0 2px 6px rgba(0, 0, 0, 0.92);
    border: 1px solid rgba(255, 255, 255, 0.12);
    white-space: pre-line;
  }
  #speaker-tag {
    display: block;
    color: #f5c542;
    font-size: ${Math.round(Math.min(width, height) * 0.028)}px;
    font-weight: 800;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    margin-bottom: 0.15em;
  }
  #fade-overlay {
    position: fixed;
    inset: 0;
    background: #0d1016;
    opacity: 0;
    pointer-events: none;
  }
  #badge {
    position: fixed;
    top: 3%;
    left: 4%;
    font-size: ${Math.max(12, Math.round(Math.min(width, height) * 0.018))}px;
    color: rgba(255,255,255,0.45);
    font-weight: 600;
    letter-spacing: 0.05em;
  }
</style>
</head>
<body>
<canvas id="stage" width="${width}" height="${height}"></canvas>
<div id="subtitle-layer"><div id="subtitle-box"><span id="speaker-tag"></span><span id="subtitle-text"></span></div></div>
<div id="fade-overlay"></div>
<script src="/renderer.js"></script>
</body>
</html>`;
}

class CdpClient {
  private ws: WebSocket;
  private nextId = 1;
  private pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();

  private constructor(ws: WebSocket) {
    this.ws = ws;
    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data)) as { id?: number; result?: unknown; error?: { message: string } };
      if (msg.id && this.pending.has(msg.id)) {
        const entry = this.pending.get(msg.id)!;
        this.pending.delete(msg.id);
        if (msg.error) entry.reject(new Error(msg.error.message));
        else entry.resolve(msg.result);
      }
    });
  }

  static async connect(wsUrl: string): Promise<CdpClient> {
    const ws = new WebSocket(wsUrl);
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('CDP WebSocket connection timeout')), 10000);
      ws.addEventListener('open', () => {
        clearTimeout(timer);
        resolve();
      });
      ws.addEventListener('error', (err) => {
        clearTimeout(timer);
        reject(new Error(`CDP WebSocket error: ${String(err)}`));
      });
    });
    return new CdpClient(ws);
  }

  async send<T = Record<string, unknown>>(method: string, params?: Record<string, unknown>): Promise<T> {
    const id = this.nextId++;
    const payload = JSON.stringify({ id, method, params });
    return new Promise<T>((resolve, reject) => {
      this.pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
      this.ws.send(payload);
    });
  }

  close(): void {
    try {
      this.ws.close();
    } catch {
      // ignore
    }
  }
}

async function waitForDevToolsJson(port: number, timeoutMs = 15000): Promise<string> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) {
        const list = (await res.json()) as Array<{ type?: string; webSocketDebuggerUrl?: string }>;
        const page = list.find((item) => item.type === 'page' && item.webSocketDebuggerUrl);
        if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
      }
    } catch {
      // Chrome still starting
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for Chrome DevTools endpoint on port ${port}`);
}

export async function renderProjectWithChrome(opts: ChromeRenderOptions): Promise<ChromeRenderResult> {
  const chromePath = detectBrowserExecutable();
  if (!chromePath) {
    throw new Error('No local Chrome/Edge executable found. Set BLOCKFRAME_CHROME_PATH to enable headless WebGL2 rendering.');
  }

  const bundlePath = opts.bundlePath ?? path.resolve(process.cwd(), 'dist', 'browser', 'renderer.js');
  if (!fs.existsSync(bundlePath)) {
    throw new Error(`Browser renderer bundle missing at "${bundlePath}". Run "npm run build" first.`);
  }

  const { width, height } = parseResolution(opts.resolution ?? opts.loaded.project.previewResolution);
  const fps = opts.loaded.project.fps;
  const quality: QualityTier = opts.quality ?? 'preview';
  const qCfg = QUALITY_PRESETS[quality];

  const scenesPayload = opts.loaded.scenes;
  const charsPayload = Object.fromEntries(opts.loaded.characters.entries());
  const sceneOffsets: Array<{ startFrame: number; endFrame: number; sceneIndex: number; durationSec: number }> = [];
  let frameCursor = 0;
  scenesPayload.forEach((s, idx) => {
    const count = Math.max(1, Math.round(s.durationSec * fps));
    sceneOffsets.push({ startFrame: frameCursor, endFrame: frameCursor + count, sceneIndex: idx, durationSec: s.durationSec });
    frameCursor += count;
  });
  const totalFrames = opts.maxFrames ? Math.min(frameCursor, opts.maxFrames) : frameCursor;

  const framesDir = path.join(path.dirname(path.resolve(opts.outputMp4Path)), '.frames_tmp');
  ensureDir(framesDir);

  const server = http.createServer((req, res) => {
    if (req.url === '/renderer.js') {
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      fs.createReadStream(bundlePath).pipe(res);
      return;
    }
    if (req.url === '/payload.json') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          width,
          height,
          fps,
          quality,
          scenes: scenesPayload,
          characters: charsPayload,
        })
      );
      return;
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(buildRenderHtml(width, height, opts.loaded.project.title));
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const srvAddr = server.address();
  if (!srvAddr || typeof srvAddr === 'string') {
    server.close();
    throw new Error('Failed to start local render server.');
  }
  const pageUrl = `http://127.0.0.1:${srvAddr.port}/render.html`;

  const cdpPort = await getFreePort();
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'blockframe-chrome-'));

  const chromeArgs = [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${userDataDir}`,
    `--window-size=${width},${height}`,
    '--disable-dev-shm-usage',
    '--disable-gpu-sandbox',
    '--enable-webgl',
    '--ignore-gpu-blocklist',
    '--use-gl=angle',
    '--use-angle=swiftshader-webgl',
    '--enable-unsafe-swiftshader',
    '--hide-scrollbars',
    '--mute-audio',
    '--no-first-run',
    '--no-default-browser-check',
    pageUrl,
  ];

  let proc: ChildProcess | undefined;
  let cdp: CdpClient | undefined;
  let framesRendered = 0;
  let framesSkippedResume = 0;

  try {
    proc = spawn(chromePath, chromeArgs, { stdio: 'ignore' });
    const wsUrl = await waitForDevToolsJson(cdpPort);
    cdp = await CdpClient.connect(wsUrl);

    await cdp.send('Page.enable');
    await cdp.send('Runtime.enable');
    await cdp.send('Emulation.setDeviceMetricsOverride', {
      width,
      height,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // Wait for renderer bundle initialization
    const readyStart = Date.now();
    while (Date.now() - readyStart < 30000) {
      const check = await cdp.send<{ result: { value?: boolean } }>('Runtime.evaluate', {
        expression: 'Boolean(window.__BF_READY)',
        returnByValue: true,
      });
      if (check.result?.value === true) break;
      const errCheck = await cdp.send<{ result: { value?: string } }>('Runtime.evaluate', {
        expression: 'window.__BF_ERROR || ""',
        returnByValue: true,
      });
      if (errCheck.result?.value) {
        throw new Error(`Browser renderer init error: ${errCheck.result.value}`);
      }
      await new Promise((r) => setTimeout(r, 150));
    }

    const activeSubs = opts.burnSubtitles !== false ? (opts.subtitles ?? []) : [];
    const imgExt = qCfg.lowMemory ? 'jpg' : 'png';
    const captureFmt = qCfg.lowMemory ? 'jpeg' : 'png';

    for (let globalFrame = 0; globalFrame < totalFrames; globalFrame++) {
      const outFramePath = path.join(framesDir, `frame_${String(globalFrame).padStart(6, '0')}.${imgExt}`);
      if (opts.resume && fs.existsSync(outFramePath) && fs.statSync(outFramePath).size > 1000) {
        framesSkippedResume++;
        continue;
      }

      const seg =
        sceneOffsets.find((s) => globalFrame >= s.startFrame && globalFrame < s.endFrame) ??
        sceneOffsets[sceneOffsets.length - 1];
      const localFrame = globalFrame - seg.startFrame;
      const globalSec = globalFrame / fps;

      const cue = activeSubs.find((c) => globalSec >= c.startSec && globalSec <= c.endSec);
      const subText = cue ? cue.text : '';
      const subSpeaker = cue?.speaker && !cue.isNarration ? cue.speaker : cue?.isNarration ? '' : '';

      const evalRes = await cdp.send<{ result: { value?: boolean }; exceptionDetails?: { text: string } }>('Runtime.evaluate', {
        expression: `window.__BF_RENDER_FRAME(${seg.sceneIndex}, ${localFrame}, ${JSON.stringify(subText)}, ${JSON.stringify(subSpeaker)})`,
        returnByValue: true,
      });
      if (evalRes.exceptionDetails) {
        throw new Error(`Frame ${globalFrame} eval failed: ${evalRes.exceptionDetails.text}`);
      }

      const shot = await cdp.send<{ data: string }>('Page.captureScreenshot', {
        format: captureFmt,
        quality: captureFmt === 'jpeg' ? 92 : undefined,
        fromSurface: true,
      });
      const imgBuf = Buffer.from(shot.data, 'base64');
      fs.writeFileSync(outFramePath, imgBuf);
      framesRendered++;
      if (opts.onProgress && (globalFrame % 10 === 0 || globalFrame === totalFrames - 1)) {
        opts.onProgress(globalFrame + 1, totalFrames);
      }
    }

    defaultLogger.info('render', `Captured ${framesRendered} frames (resumed ${framesSkippedResume}). Encoding MP4...`);

    encodeImageSequenceToMp4({
      framesPattern: path.join(framesDir, `frame_%06d.${imgExt}`),
      audioWavPath: opts.audioWavPath,
      outputMp4Path: opts.outputMp4Path,
      fps,
      quality,
      width,
      height,
    });

    const validation = validateRenderedMp4(opts.outputMp4Path, {
      expectedWidth: width,
      expectedHeight: height,
      expectedFps: fps,
    });

    if (!opts.keepFrames && validation.passed) {
      fs.rmSync(framesDir, { recursive: true, force: true });
    }

    return {
      outputMp4Path: opts.outputMp4Path,
      framesRendered,
      framesSkippedResume,
      totalFrames,
      width,
      height,
      fps,
      rendererBackend: 'chrome-webgl2-cdp',
      validation,
    };
  } finally {
    cdp?.close();
    if (proc) {
      try {
        proc.kill();
      } catch {
        // ignore
      }
    }
    server.close();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore locked temp cleanup on Windows
    }
  }
}
