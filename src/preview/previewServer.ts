import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { resolveSafePath, writeJsonFile } from '../core/paths.js';
import { ProjectSchema, SceneSchema } from '../core/schemas.js';
import { loadProject } from '../orchestrator/projectOrchestrator.js';

/**
 * Local functional 3D Preview & Project Editing HTTP server.
 * Serves a real Three.js WebGL2 viewport, scene/character/environment lists,
 * timeline scrubber, camera/audio/subtitle previews, and live JSON editing & save.
 */

function buildStudioHtml(): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>BLOCKFRAME Studio Preview</title>
<style>
  :root { --bg: #0f141d; --panel: #171e2b; --border: #2a3447; --ink: #e8eef7; --muted: #9aa7bd; --accent: #4c8bf5; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: "Segoe UI", system-ui, sans-serif; background: var(--bg); color: var(--ink); display: grid; grid-template-columns: 280px 1fr 340px; grid-template-rows: 52px 1fr 120px; height: 100vh; }
  header { grid-column: 1 / 4; background: var(--panel); border-bottom: 1px solid var(--border); display: flex; align-items: center; justify-content: space-between; padding: 0 16px; }
  header h1 { font-size: 15px; margin: 0; letter-spacing: 0.04em; }
  aside { background: var(--panel); border-right: 1px solid var(--border); padding: 12px; overflow: auto; }
  aside.right { border-right: none; border-left: 1px solid var(--border); }
  main { display: flex; align-items: center; justify-content: center; background: #0a0e14; position: relative; overflow: hidden; }
  canvas { max-width: 100%; max-height: 100%; border: 1px solid var(--border); background: #141a24; }
  footer { grid-column: 1 / 4; background: var(--panel); border-top: 1px solid var(--border); padding: 10px 16px; display: flex; flex-direction: column; gap: 8px; }
  .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); margin: 12px 0 6px; }
  .item { padding: 7px 9px; border: 1px solid var(--border); border-radius: 6px; margin-bottom: 6px; cursor: pointer; font-size: 13px; background: #121824; }
  .item.active { border-color: var(--accent); background: #1a2840; }
  label { display: block; font-size: 12px; color: var(--muted); margin: 8px 0 4px; }
  input, select, textarea, button { font: inherit; font-size: 12px; }
  input, select, textarea { width: 100%; padding: 6px 8px; background: #0f141d; color: var(--ink); border: 1px solid var(--border); border-radius: 4px; }
  button { background: var(--accent); color: #fff; border: none; border-radius: 5px; padding: 6px 12px; cursor: pointer; font-weight: 600; }
  button.secondary { background: #263144; }
  .row { display: flex; gap: 8px; align-items: center; }
  #subtitle-preview { position: absolute; bottom: 14%; left: 12%; right: 12%; text-align: center; pointer-events: none; font-size: 16px; font-weight: 700; text-shadow: 0 2px 6px #000; }
  #status { font-size: 12px; color: var(--muted); }
</style>
</head>
<body>
<header>
  <h1>BLOCKFRAME ULTIMATE — 3D Studio Preview</h1>
  <div class="row">
    <span id="status">Loading project...</span>
    <button id="btn-save">Save Changes</button>
  </div>
</header>
<aside>
  <div class="section-title">Scenes</div>
  <div id="scene-list"></div>
  <div class="section-title">Characters</div>
  <div id="char-list"></div>
  <div class="section-title">Environment</div>
  <div id="env-info" style="font-size:12px;color:var(--muted)"></div>
</aside>
<main>
  <canvas id="stage" width="540" height="960"></canvas>
  <div id="subtitle-preview"></div>
</main>
<aside class="right">
  <div class="section-title">Active Scene Settings</div>
  <label>Duration (seconds)</label>
  <input id="inp-duration" type="number" step="0.5" min="1" />
  <label>Lighting Preset</label>
  <select id="inp-lighting">
    <option value="school-interior">school-interior</option>
    <option value="daylight">daylight</option>
    <option value="sunset">sunset</option>
    <option value="night">night</option>
    <option value="interior-warm">interior-warm</option>
    <option value="horror">horror</option>
    <option value="mystery">mystery</option>
    <option value="street">street</option>
    <option value="dramatic-spotlight">dramatic-spotlight</option>
    <option value="soft-studio">soft-studio</option>
  </select>
  <label>Primary Actor Position X, Y, Z</label>
  <input id="inp-actor-pos" type="text" placeholder="0, 0, -2.5" />
  <label>Camera Shot #1 FOV</label>
  <input id="inp-cam-fov" type="number" min="20" max="90" />
  <div class="section-title">Audio Tracks</div>
  <div id="audio-list" style="font-size:12px;color:var(--muted)"></div>
  <div class="section-title">Dialogue / Subtitles</div>
  <div id="sub-list" style="font-size:12px;color:var(--muted)"></div>
</aside>
<footer>
  <div class="row">
    <button id="btn-play">Play</button>
    <button id="btn-pause" class="secondary">Pause</button>
    <span id="timecode" style="font-family:monospace;font-size:13px;min-width:110px">0.00s / 0.00s</span>
    <input id="scrubber" type="range" min="0" max="100" value="0" style="flex:1" />
  </div>
  <div style="font-size:11px;color:var(--muted)">All edits persist directly to the real project scene JSON files on disk.</div>
</footer>
<script src="/renderer.js"></script>
<script>
(async () => {
  const payloadRes = await fetch('/payload.json');
  const data = await payloadRes.json();
  let activeIdx = 0;
  let playing = false;
  let currentFrame = 0;
  let rafId = 0;

  const sceneList = document.getElementById('scene-list');
  const charList = document.getElementById('char-list');
  const envInfo = document.getElementById('env-info');
  const audioList = document.getElementById('audio-list');
  const subList = document.getElementById('sub-list');
  const inpDuration = document.getElementById('inp-duration');
  const inpLighting = document.getElementById('inp-lighting');
  const inpActorPos = document.getElementById('inp-actor-pos');
  const inpCamFov = document.getElementById('inp-cam-fov');
  const scrubber = document.getElementById('scrubber');
  const timecode = document.getElementById('timecode');
  const subPreview = document.getElementById('subtitle-preview');
  const statusEl = document.getElementById('status');

  function renderLists() {
    sceneList.innerHTML = '';
    data.scenes.forEach((sc, idx) => {
      const div = document.createElement('div');
      div.className = 'item' + (idx === activeIdx ? ' active' : '');
      div.textContent = sc.sceneId + ' (' + sc.durationSec + 's)';
      div.onclick = () => { activeIdx = idx; currentFrame = 0; syncInputs(); renderLists(); draw(); };
      sceneList.appendChild(div);
    });
    charList.innerHTML = '';
    Object.values(data.characters).forEach((ch) => {
      const div = document.createElement('div');
      div.className = 'item';
      div.textContent = ch.displayName + ' [' + ch.rig + ']';
      charList.appendChild(div);
    });
    const sc = data.scenes[activeIdx];
    envInfo.textContent = 'Preset: ' + sc.environment.preset + ' | Seed: ' + sc.seed;
    audioList.textContent = (sc.audioCues || []).length
      ? sc.audioCues.map((c) => c.id + ' @ ' + c.atSec + 's').join('\\n')
      : 'Global VO/Dialogue/Music mix attached';
    subList.innerHTML = (data.subtitles || []).map((c) => '<div>' + c.startSec + 's: ' + c.text + '</div>').join('') || 'No cues loaded';
  }

  function syncInputs() {
    const sc = data.scenes[activeIdx];
    inpDuration.value = sc.durationSec;
    inpLighting.value = sc.lighting.preset;
    inpActorPos.value = sc.actors[0] ? sc.actors[0].spawn.position.join(', ') : '';
    inpCamFov.value = sc.shots[0] ? sc.shots[0].fov : 44;
    const maxF = Math.max(1, Math.round(sc.durationSec * data.fps) - 1);
    scrubber.max = String(maxF);
  }

  function draw() {
    const sc = data.scenes[activeIdx];
    const t = currentFrame / data.fps;
    const total = sc.durationSec;
    timecode.textContent = t.toFixed(2) + 's / ' + total.toFixed(2) + 's';
    scrubber.value = String(currentFrame);
    if (window.__BF_RENDER_FRAME) {
      window.__BF_RENDER_FRAME(activeIdx, currentFrame, '', '');
    }
    const cue = (data.subtitles || []).find((c) => t >= c.startSec && t <= c.endSec);
    subPreview.textContent = cue ? cue.text : '';
  }

  function waitReady() {
    if (window.__BF_READY) {
      statusEl.textContent = 'Loaded: ' + data.title;
      syncInputs();
      renderLists();
      draw();
    } else {
      setTimeout(waitReady, 100);
    }
  }
  waitReady();

  scrubber.oninput = () => { currentFrame = Number(scrubber.value); draw(); };
  document.getElementById('btn-play').onclick = () => {
    if (playing) return;
    playing = true;
    const tick = () => {
      if (!playing) return;
      const maxF = Math.max(1, Math.round(data.scenes[activeIdx].durationSec * data.fps) - 1);
      currentFrame = (currentFrame + 1) % (maxF + 1);
      draw();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  };
  document.getElementById('btn-pause').onclick = () => { playing = false; cancelAnimationFrame(rafId); };

  document.getElementById('btn-save').onclick = async () => {
    const sc = data.scenes[activeIdx];
    sc.durationSec = Math.max(1, Number(inpDuration.value) || sc.durationSec);
    sc.lighting.preset = inpLighting.value;
    if (sc.shots[0]) {
      sc.shots[0].fov = Math.max(20, Math.min(90, Number(inpCamFov.value) || 44));
      sc.shots[sc.shots.length - 1].endSec = sc.durationSec;
    }
    if (sc.actors[0] && inpActorPos.value.trim()) {
      const nums = inpActorPos.value.split(',').map((s) => Number(s.trim()));
      if (nums.length === 3 && nums.every(Number.isFinite)) sc.actors[0].spawn.position = nums;
    }
    const resp = await fetch('/api/scene/' + encodeURIComponent(sc.sceneId), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sc),
    });
    const out = await resp.json();
    statusEl.textContent = resp.ok ? 'Saved ' + sc.sceneId + '!' : 'Save failed: ' + out.error;
    renderLists();
  };
})();
</script>
</body>
</html>`;
}

export function startPreviewServer(projectJsonPath: string, port = 4310): Promise<{ url: string; close: () => void }> {
  const bundlePath = path.resolve(process.cwd(), 'dist', 'browser', 'renderer.js');
  const loaded = loadProject(projectJsonPath);

  const server = http.createServer((req, res) => {
    const urlPath = (req.url ?? '/').split('?')[0];

    if (urlPath === '/renderer.js') {
      if (!fs.existsSync(bundlePath)) {
        res.writeHead(404);
        res.end('Renderer bundle missing. Run npm run build.');
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/javascript; charset=utf-8' });
      fs.createReadStream(bundlePath).pipe(res);
      return;
    }

    if (urlPath === '/payload.json') {
      const fresh = loadProject(projectJsonPath);
      const subtitles: Array<{ startSec: number; endSec: number; text: string }> = [];
      for (const s of fresh.voiceover?.segments ?? []) subtitles.push({ startSec: s.startSec, endSec: s.endSec, text: s.text });
      for (const l of fresh.dialogue?.lines ?? []) subtitles.push({ startSec: l.startSec, endSec: l.endSec, text: l.text });
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          title: fresh.project.title,
          width: 540,
          height: 960,
          fps: fresh.project.fps,
          quality: 'preview',
          scenes: fresh.scenes,
          characters: Object.fromEntries(fresh.characters.entries()),
          subtitles,
        })
      );
      return;
    }

    if (req.method === 'PUT' && urlPath.startsWith('/api/scene/')) {
      const sceneId = decodeURIComponent(urlPath.slice('/api/scene/'.length));
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        try {
          const parsed = SceneSchema.parse(JSON.parse(body));
          if (parsed.sceneId !== sceneId) {
            throw new Error('Scene ID mismatch.');
          }
          const idx = loaded.scenes.findIndex((s) => s.sceneId === sceneId);
          if (idx === -1) throw new Error(`Unknown scene "${sceneId}".`);
          const targetRef = loaded.project.scenes[idx];
          const targetPath = resolveSafePath(loaded.rootDir, targetRef);
          writeJsonFile(targetPath, parsed);
          loaded.scenes[idx] = parsed;
          const totalDur = loaded.scenes.reduce((a, b) => a + b.durationSec, 0);
          const updatedProj = ProjectSchema.parse({ ...loaded.project, durationSec: Number(totalDur.toFixed(2)) });
          writeJsonFile(loaded.projectPath, updatedProj);
          loaded.project = updatedProj;
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: true, sceneId }));
        } catch (err) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ ok: false, error: err instanceof Error ? err.message : String(err) }));
        }
      });
      return;
    }

    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(buildStudioHtml());
  });

  return new Promise((resolve) => {
    server.listen(port, '127.0.0.1', () => {
      const addr = server.address();
      const actualPort = addr && typeof addr !== 'string' ? addr.port : port;
      resolve({
        url: `http://127.0.0.1:${actualPort}`,
        close: () => server.close(),
      });
    });
  });
}
