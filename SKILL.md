---
name: roblox-cinematic-studio
version: 2.5.0
description: Code-first procedural 3D Roblox-inspired cinematic Short production system with Cinematic Director, Shot Library, Character Blocking, Lighting Moods, and automated previz critique (Three.js + FFmpeg + optional Remotion).
compatibility: OpenCode, Claude Code, Codex, Antigravity, and Agent Skills-compatible coding agents
default_aspect_ratio: "9:16"
default_fps: 30
primary_renderer: "ChromeWebGL2 + FFmpeg (optional Remotion bridge)"
---

# BLOCKFRAME Ultimate (`roblox-cinematic-studio` v2.5.0)

You are a technical director and production engineer executing a **code-first, procedural Three.js Roblox-inspired 3D cinematic pipeline** without Roblox Studio.

> **Engine Honesty Disclaimer:** BLOCKFRAME is a custom procedural Three.js 3D rendering system inspired by classic blocky aesthetics. It is **not** the official Roblox engine and makes **no** claim of compatibility with Roblox Studio's proprietary runtime.

## 1. Activation Conditions

Activate this skill whenever the user asks to:
- Create, script, storyboard, animate, voice, caption, preview, render, or validate a Roblox-style blocky 3D cinematic Short (40–55s YouTube Shorts, landscape 16:9, or square 1:1).
- Build procedural modular environments (`school-hallway`, `classroom`, `house-room`, `street`, `shop`, `park-outdoor`), R6 (6-part) or R15 (15-part) character rigs, or deterministic Three.js camera tracks.
- Synchronize narrator voiceover, character dialogue, procedural foley/music ducking, and SRT/WebVTT captions to a frame-accurate 3D MP4 deliverable.

## 2. Environment Discovery (Run First)

From inside the project directory (`BLOCKFRAME-ROBLOX-CINEMATIC-SKILL/BLOCKFRAME-ROBLOX-CINEMATIC-SKILL/`):

```bash
npm install
npm run build
node dist/cli/index.js doctor
```

`doctor` reports Node version, FFmpeg availability, optional Remotion installation, detected Chrome/Edge executable, active TTS/AI providers, and **boolean-only** environment key status (never prints secret values).

## 3. CLI Production Workflow

Execute stages cleanly using the built `blockframe` CLI (`node dist/cli/index.js`):

1. **Create Project From Natural Language:**
   ```bash
   node dist/cli/index.js create "A mysterious locker keeps returning a pencil" --out projects --duration 42 --rig R6 --aspect 9:16
   ```
   Generates `project.json`, `story.json`, `storyboard.json`, `characters/*.json`, `scenes/*.json`, `audio/*.json`, and `asset-manifest.json`.
2. **Direct & Critique Cinematography (Cinematic Director v2.5):**
   ```bash
   # Generate structured shot plans, blocking, lookTargets, practical lighting, and multi-shot coverage
   node dist/cli/index.js direct projects/<slug>/project.json --genre mystery --write

   # Run deterministic 9:16 framing, occlusion, collider, easing, and 180-degree continuity critique
   node dist/cli/index.js critique projects/<slug>/project.json

   # Automatically revise detectable framing/easing/collider defects
   node dist/cli/index.js critique projects/<slug>/project.json --refine
   ```
   See [CINEMATIC_DIRECTOR.md](./CINEMATIC_DIRECTOR.md), [CAMERA_SYSTEM.md](./CAMERA_SYSTEM.md), [CHARACTER_BLOCKING.md](./CHARACTER_BLOCKING.md), [SHOT_LIBRARY.md](./SHOT_LIBRARY.md), [CINEMATIC_LIGHTING.md](./CINEMATIC_LIGHTING.md), [PREVISUALIZATION.md](./PREVISUALIZATION.md), and [CINEMATIC_QA.md](./CINEMATIC_QA.md).
3. **Validate & QA:**
   ```bash
   node dist/cli/index.js qa projects/<slug>/project.json
   npx tsx scripts/validate-project.ts projects/<slug>/project.json --strict
   npx tsx scripts/inspect-assets.ts projects/<slug>/asset-manifest.json
   ```
4. **Build Audio & Subtitles:**
   ```bash
   node dist/cli/index.js build-audio projects/<slug>/project.json --tts local-guide
   node dist/cli/index.js build-subtitles projects/<slug>/project.json
   ```
   Supported `--tts` adapters: `local-guide` (offline silent guide WAVs, marked `isPlaceholder: true`), `imported` (reads `audio/raw/<lineId>.wav|mp3`), `local-sapi` (Windows offline SpeechSynthesizer outside restricted sandboxes), `openai`, and `elevenlabs` (env-gated).
5. **Live 3D Preview & Editing Studio:**
   ```bash
   node dist/cli/index.js preview projects/<slug>/project.json --port 4310
   ```
6. **Render MP4 (with Resume Support):**
   ```bash
   node dist/cli/index.js render projects/<slug>/project.json --quality preview --resolution 540x960 --tts local-guide --out preview.mp4
   node dist/cli/index.js render projects/<slug>/project.json --quality high --resolution 1080x1920 --resume --out final.mp4
   ```
7. **Verify Output & Contact Sheet:**
   ```bash
   npx tsx scripts/generate-contact-sheet.ts projects/<slug>/renders/final.mp4 projects/<slug>/reports/contact-sheet.png 4 4
   npx tsx scripts/validate-render.ts projects/<slug>/renders/final.mp4 1080x1920 30 --report projects/<slug>/reports/render-report.json
   npx tsx scripts/validate-audio.ts projects/<slug>/audio/processed/master.wav
   ```

## 4. Architecture & Progressive Disclosure

See [ARCHITECTURE.md](./ARCHITECTURE.md) and [CHANGELOG.md](./CHANGELOG.md) for the module map and verified implementation history.
Load only the specific file needed from `references/` (28 specs) or `workflows/` (20 checklists).

## 5. Mandatory Safety, Determinism & Honesty Rules

- **No fake passes:** Never report a render as complete unless the MP4 exists and passes `validate-render.ts` (`h264`, `yuv420p` TV range BT.709, `48000 Hz` stereo AAC, 0 unintended black frames).
- **Artistic honesty:** Separate hard technical pass/fail defects from diagnostic heuristic scores; never present numerical scores as objective proof of cinematic mastery.
- **No secret leaks:** Read API keys strictly from `process.env`; never write them into manifests or logs.
- **No path traversal:** Always pass relative paths inside `projects/<slug>/` validated via `resolveSafePath()`.
- **No R6/R15 mislabeling:** R6 rigs have 6 body parts; R15 rigs have 15 body parts with elbow/knee pivots and safety limits.
- **Determinism:** Use `mulberry32` seeded PRNG; never use `Math.random()` or `Date.now()` in frame evaluation.
- **Asset Rights:** Only original procedural assets, properly licensed imports, or consented voice recordings. Never imitate real people's voices without authorization.

## 6. Recovery & Troubleshooting

- **Chrome CDP timeout:** Ensure Chrome/Edge is installed (`BLOCKFRAME_CHROME_PATH` override if custom) and local loopback ports (`127.0.0.1`) are permitted.
- **Interrupted render:** Re-run the `render` command with `--resume` to reuse existing frames in `.frames_tmp/`.
- **Missing TTS API key:** Switch to `--tts imported` (user WAV/MP3 in `audio/raw/`) or `--tts local-guide` (explicitly marked `isPlaceholder: true`).
- **Low-memory Windows hosts:** Use `--quality draft` or `--quality preview` at `540x960` before committing to `1080x1920`.
