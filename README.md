<div align="center">

# 🎬 BLOCKFRAME

### Roblox-style cinematic Shorts, generated entirely from code — by AI coding agents.

**An agent skill + working TypeScript production engine that turns a one-line story prompt into a storyboard, procedural 3D world, R6/R15 characters, animation, camera moves, voiceover, audio mix, subtitles, QA report, and a real playable MP4 — no Roblox Studio required.**

[![Version](https://img.shields.io/badge/version-2.5.0-blue.svg)](CHANGELOG.md)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![Node](https://img.shields.io/badge/Node.js-%E2%89%A520-339933.svg?logo=node.js&logoColor=white)](INSTALLATION.md)
[![Tests](https://img.shields.io/badge/tests-26%20passing-brightgreen.svg)](#testing--quality-gates)
[![Agents](https://img.shields.io/badge/agents-OpenCode%20%C2%B7%20Claude%20Code%20%C2%B7%20Codex%20%C2%B7%20Generic-purple.svg)](COMPATIBILITY.md)
[![Showreel](https://img.shields.io/badge/showreel-watch%20the%20MP4-ff69b4.svg)](examples/blockframe-cinematic-showreel/renders/BLOCKFRAME_CINEMATIC_SHOWREEL.mp4)

[**▶ Watch the cinematic showreel**](examples/blockframe-cinematic-showreel/renders/BLOCKFRAME_CINEMATIC_SHOWREEL.mp4) · [**Showreel project**](examples/blockframe-cinematic-showreel/) · [**Cinematic Director**](CINEMATIC_DIRECTOR.md) · [**Skill contract**](SKILL.md) · [**Architecture**](ARCHITECTURE.md) · [**Install**](INSTALLATION.md)

</div>

---

## 📽️ See it in action

> **Featured showreel:** **`BLOCKFRAME_CINEMATIC_SHOWREEL`** — a 15-second, 7-shot vertical (9:16) Roblox-style hallway mystery sequence showcasing BLOCKFRAME v2.5's **Cinematic Director**, executable shot library, character blocking, live `lookTargets` head tracking, warm/cool practical lighting, unobstructed door-swing reveal, and mobile caption safety.

<a href="examples/blockframe-cinematic-showreel/renders/BLOCKFRAME_CINEMATIC_SHOWREEL.mp4">
  <img src="examples/blockframe-cinematic-showreel/reports/contact-sheet.png" alt="Contact sheet: 16 frames from the BLOCKFRAME v2.5 cinematic showreel showing establishing wide, clue insert, medium 3/4, over-the-shoulder, Locker 14 door-swing reveal, shocked reaction close-up, and closing two-shot" width="760" />
</a>

<p align="center">
  <a href="examples/blockframe-cinematic-showreel/renders/BLOCKFRAME_CINEMATIC_SHOWREEL.mp4"><b>▶ Open the showreel video (MP4, 15 s · 540×960 · 30 FPS · H.264 High / AAC 48 kHz stereo · yuv420p BT.709 · 450 frames · 0 black frames)</b></a>
</p>

| Showreel deliverable | File |
| --- | --- |
| 🎞️ Rendered showreel | [`examples/blockframe-cinematic-showreel/renders/BLOCKFRAME_CINEMATIC_SHOWREEL.mp4`](examples/blockframe-cinematic-showreel/renders/BLOCKFRAME_CINEMATIC_SHOWREEL.mp4) |
| 🖼️ Contact sheet (4×4 grid) | [`examples/blockframe-cinematic-showreel/reports/contact-sheet.png`](examples/blockframe-cinematic-showreel/reports/contact-sheet.png) |
| 🆚 Baseline vs. upgraded comparison | [`examples/blockframe-cinematic-showreel/reports/before-after-comparison.png`](examples/blockframe-cinematic-showreel/reports/before-after-comparison.png) |
| 📸 Shot stills (`SR01`–`SR07`) | [`examples/blockframe-cinematic-showreel/reports/shots/`](examples/blockframe-cinematic-showreel/reports/shots/) |
| 📋 Project manifest | [`examples/blockframe-cinematic-showreel/project.json`](examples/blockframe-cinematic-showreel/project.json) |
| 🎬 7-shot storyboard | [`examples/blockframe-cinematic-showreel/storyboard.json`](examples/blockframe-cinematic-showreel/storyboard.json) |
| 🧍 Character definitions | [`examples/blockframe-cinematic-showreel/characters/`](examples/blockframe-cinematic-showreel/characters/) |
| 🏫 Directed scene JSON | [`examples/blockframe-cinematic-showreel/scenes/s01-showreel.json`](examples/blockframe-cinematic-showreel/scenes/s01-showreel.json) |
| 🔊 Mixed audio master + stems | [`examples/blockframe-cinematic-showreel/audio/`](examples/blockframe-cinematic-showreel/audio/) |
| 💬 Captions (SRT + VTT) | [`examples/blockframe-cinematic-showreel/subtitles/`](examples/blockframe-cinematic-showreel/subtitles/) |
| ✅ QA + render reports | [`examples/blockframe-cinematic-showreel/reports/`](examples/blockframe-cinematic-showreel/reports/) |

### Before vs. After (v2.0 baseline → v2.5 Cinematic Director)

<img src="examples/blockframe-cinematic-showreel/reports/before-after-comparison.png" alt="Side-by-side comparison: left shows v2.0 baseline contact sheet, right shows v2.5 upgraded cinematic showreel contact sheet" width="840" />

> **Honesty notice:** BLOCKFRAME is a **custom procedural Three.js 3D rendering system** inspired by classic blocky aesthetics. It is **not** the official Roblox engine, is not affiliated with or endorsed by Roblox Corporation, and makes **no** claim of compatibility with Roblox Studio's proprietary runtime. The bundled showreel is a verified 15-second `540×960` render (450 frames) produced under software WebGL (SwiftShader) with strict `yuv420p` TV-range BT.709 encoding and `-15.9 LUFS` mixed audio (`local-guide` silent speech + synthesized foley/music bed); `1080×1920` / `1440×2560` masters are reproducible locally with the same CLI commands.

---

## ✨ What is BLOCKFRAME?

BLOCKFRAME is two things in one repository:

1. **An agent skill** — [`SKILL.md`](SKILL.md) plus 28 deep technical references, 20 step-by-step workflows, 9 JSON templates, and 6 runnable starter scripts. Drop it into OpenCode, Claude Code, Codex, Antigravity, or any Agent Skills-compatible tool, and the agent knows how to direct, build, voice, caption, render, and QA a blocky 3D Short end to end.
2. **A working production engine** — a modular, strictly-typed TypeScript (`src/`) pipeline with a unified `blockframe` CLI, **Cinematic Director**, 26 passing automated tests, and verified playable H.264/AAC MP4 showreel output.

It is **code-first and deterministic**: every random decision uses a seeded PRNG (`mulberry32`), frame evaluation is a pure function of `(sceneData, timeSec, frameIndex, fps)`, and every stage can be inspected, re-run, tested, or resumed.

### Feature highlights

| Category | What you get |
| --- | --- |
| 📝 **Story & storyboard** | Deterministic premise/hook/beat generation, retention scoring, storyboard conversion, continuity validation, optional env-gated AI providers (OpenAI / Gemini) with offline fallback |
| 🧍 **Characters** | Canonical **R6 (6-part)** and **R15 (15-part)** Three.js rigs, elbow/knee pivots, joint safety limits, 12 procedural face decals, hair, accessories, presets, integrity checks |
| 🏫 **Procedural worlds** | 6 modular environments — `school-hallway`, `classroom`, `house-room`, `street`, `shop`, `park-outdoor` — with procedural textures, collision boxes, deterministic seeding, and glTF 2.0 export |
| 🏃 **Animation** | 15 clips on both rigs (idle, walk, run, jump, wave, point, sit, talk, react…), quaternion slerp blending, seeded blinking/breathing, timeline validation |
| 🎥 **Cinematic Director & camera** | Structured `ShotDirectorNote` plans, coverage planner, **24 executable shot presets**, 14 shot sizes, 11 angles, 13 composition rules, 23 movements, 11 easings (`cubicBezier`, `smoothDamp`, `spring`), lens metrics, Dutch roll, FOV racking |
| 🎭 **Blocking & previz critique** | Grounded staging, 180-degree axis checks, live `lookTargets` head/torso tracking, walk/run heading, deterministic 9:16 screen-space critique & auto-revision loop |
| 💡 **Lighting & materials** | 10 lighting presets, 10 mood profiles, 4-layer rig (hemi + key + fill + rim), practical point/spot lights, ACES Filmic exposure, Draft / Preview / High / Final quality tiers |
| 🎙️ **Voiceover & dialogue** | Provider-agnostic TTS adapters (`local-guide`, `local-sapi`, `imported`, `openai`, `elevenlabs`), pronunciation dictionary, retry/timeout, SHA-256 disk cache, user WAV/MP3 import |
| 🔊 **Audio & sound design** | Original procedural foley & music WAV synthesis, FFmpeg timeline mix, sidechain ducking under speech, EBU R128 loudness normalization, clipping detection |
| 💬 **Subtitles** | SRT + WebVTT export, word-level timing estimates, speaker labels, safe-zone wrapping, overlap validation — burn-in supported by the renderer |
| 🎞️ **Rendering** | Built-in headless Chrome/Edge **WebGL2 CDP frame capture** + FFmpeg H.264/AAC encoding (`yuv420p`, TV range, 48 kHz stereo, `+faststart`), resume support, optional [Remotion](src/remotion/) bridge |
| ✅ **QA & repair** | Automated QC across story, rigs, scenes, assets, audio, subtitles, and MP4; JSON reports, contact sheets, black-frame scan, SHA-256 asset verification, strict validators |
| 🖥️ **Preview studio** | Local HTTP preview server serving a real Three.js viewport, scene/character/environment lists, timeline scrubber, and live scene JSON editing |
| 🤖 **Agent-friendly** | Standard `SKILL.md` frontmatter, progressive disclosure, POSIX paths, standard CLI exit codes, secret-redacting logs, env-gated providers |
| 🔐 **Safety & determinism** | `resolveSafePath()` path-traversal guard, Zod-validated project JSON, secrets read only from `process.env`, seeded PRNG everywhere |

---

## 🔁 How it works

```text
[Natural-language prompt / CLI args]
        │
        ▼
[A. Story Engine + optional AI adapter (or deterministic local generator)]
        │  ──► story.json + storyboard.json
        ▼
[B. Project Orchestrator]
        │  ──► project.json + characters/*.json + scenes/*.json + asset-manifest.json
        ▼
[I. Voiceover Engine]  imported │ local-guide │ local-sapi │ openai │ elevenlabs
        │  ──► audio/tts/*.wav (measured with ffprobe)
        ▼
[J. Audio & Sound Design Engine]  procedural foley/music + ducking + loudnorm
        │  ──► audio/processed/master.wav
        ▼
[K. Subtitle Engine]  ──► subtitles/captions.srt + captions.vtt
        ▼
[C–H. Procedural 3D Engine]  R6/R15 rigs · world · lighting · animation · camera
        ▼
[L. Video Renderer]  headless Chrome/Edge WebGL2 (CDP) frame capture + FFmpeg H.264/AAC
        │  ──► renders/clean.mp4 + renders/final.mp4
        ▼
[M. QA Engine]  ──► reports/qc-report.json + render-report.json + contact-sheet.png
```

Full module-by-module breakdown: [`ARCHITECTURE.md`](ARCHITECTURE.md).

---

## 🚀 Quick Start

### Prerequisites

| Tool | Requirement | Purpose |
| --- | --- | --- |
| **Node.js** | `20.x+` (tested on `v26.8.1`) | Runtime, build, CLI, tests |
| **npm** | `9.x+` (tested on `11.19.0`) | Package management |
| **FFmpeg + ffprobe** | `6.x+` (tested on `9.0.2`) | Audio mix, MP4 encoding, QC probes |
| **Chrome or Edge** | Locally installed | Headless WebGL2 frame capture (no extra browser download) |

Optional: Remotion peer packages (`remotion`, `@remotion/cli`, `@remotion/three`, `@react-three/fiber`, `react`, `react-dom`) if you prefer the Remotion bridge instead of the built-in renderer. See [`INSTALLATION.md`](INSTALLATION.md).

### Install & verify

```bash
git clone https://github.com/heyitssuzain/BlockFrame.git
cd BlockFrame

npm install
npm run build
npm test
node dist/cli/index.js doctor
```

`doctor` prints Node version, FFmpeg availability, Remotion status, detected Chrome/Edge path, active TTS/AI providers, and **boolean-only** environment key presence (it never prints secret values).

### Create and render your first Short

```bash
# 1. Turn a one-line idea into a full project (story, storyboard, cast, scenes, manifest)
node dist/cli/index.js create "A mysterious locker keeps returning a pencil" \
  --out projects --duration 42 --rig R6 --aspect 9:16

# 2. Validate + QA the generated project
node dist/cli/index.js qa projects/locker-returns-pencil/project.json

# 3. Build the audio mix and subtitles (local-guide = offline timed placeholder; see TTS note below)
node dist/cli/index.js build-audio projects/locker-returns-pencil/project.json --tts local-guide
node dist/cli/index.js build-subtitles projects/locker-returns-pencil/project.json

# 4. Render a fast preview MP4
node dist/cli/index.js render projects/locker-returns-pencil/project.json \
  --quality preview --resolution 540x960 --tts local-guide --out preview.mp4

# 5. Render the final master (resumable)
node dist/cli/index.js render projects/locker-returns-pencil/project.json \
  --quality high --resolution 1080x1920 --resume --out final.mp4
```

Or replay the bundled example:

```bash
node dist/cli/index.js qa examples/locker-mystery/project.json
node dist/cli/index.js preview examples/locker-mystery/project.json --port 4310
node dist/cli/index.js render examples/locker-mystery/project.json \
  --quality preview --resolution 540x960 --tts local-guide --out preview.mp4
```

### Verify a render

```bash
npx tsx scripts/validate-render.ts projects/<slug>/renders/final.mp4 1080x1920 30 \
  --report projects/<slug>/reports/render-report.json
npx tsx scripts/validate-audio.ts projects/<slug>/audio/processed/master.wav --strict
npx tsx scripts/generate-contact-sheet.ts projects/<slug>/renders/final.mp4 \
  projects/<slug>/reports/contact-sheet.png 4 4
```

---

## 🖥️ CLI reference

Invoke the built CLI as `node dist/cli/index.js <command>` (or install the package and use `blockframe`).

| Command | What it does | Key flags |
| --- | --- | --- |
| `doctor` | Reports environment health (Node, FFmpeg, Remotion, Chrome, providers, key presence) | — |
| `create "<prompt>"` | Generates `project.json`, `story.json`, `storyboard.json`, `characters/*.json`, `scenes/*.json`, `audio/*.json`, `asset-manifest.json` (directed & critiqued automatically) | `--out <dir>` · `--duration <sec>` · `--rig R6\|R15` · `--aspect 9:16\|16:9\|1:1` |
| `direct <project.json>` | Runs the Cinematic Director to plan shots, blocking, `lookTargets`, practical lights, and coverage | `--genre mystery\|comedy\|suspense\|emotional\|adventure\|slice-of-life` · `--write` |
| `critique <project.json>` | Deterministic 9:16 framing, occlusion, collider, easing, and 180° continuity evaluator | `--refine` |
| `validate <project.json>` | Runs project QA checks; non-zero exit on failure | — |
| `qa <project.json>` | Same gate as `validate`; can also inspect a rendered MP4 | `--mp4 <file>` |
| `build-audio <project.json>` | Synthesizes/imports voiceover, builds foley/music, ducks, normalizes → `audio/processed/master.wav` | `--tts local-guide\|local-sapi\|imported\|openai\|elevenlabs` |
| `build-subtitles <project.json>` | Writes `subtitles/captions.srt` and `captions.vtt` | — |
| `render <project.json>` | Full pipeline: audio → subtitles → frame capture → encode → validate → QA | `--quality draft\|preview\|high\|final` · `--resolution WxH` · `--tts <provider>` · `--resume` · `--max-frames N` · `--out <file.mp4>` |
| `preview <project.json>` | Starts the local 3D Preview & Editing Studio web server | `--port 4310` (default) |

### Utility scripts (`scripts/`)

| Script | Purpose |
| --- | --- |
| `validate-project.ts <project.json> [--strict]` | Strict Zod validation, path-traversal safety, shot interval checks |
| `inspect-assets.ts <asset-manifest.json>` | Verifies asset entries, SHA-256 checksums, licenses, voice consent, path safety |
| `build-scene.ts <scene.json>` | Builds a canonical 6-part R6 or 15-part R15 mesh spec with character palettes |
| `validate-render.ts <mp4> [WxH] [fps] [--report <json>]` | Checks H.264, `yuv420p` TV range, 48 kHz stereo AAC, resolution, FPS, duration, black frames |
| `validate-audio.ts <wav> [--strict]` | EBU R128 loudness, true peak, clipping/silence detection, JSON report |
| `generate-contact-sheet.ts <mp4> <png> [cols] [rows]` | Tile sampled frames into a QA contact sheet |
| `bundle-browser.mjs` | Bundles the Three.js browser renderer used by headless capture (run by `npm run build`) |

### npm scripts

| Script | Action |
| --- | --- |
| `npm run build` | Compile TypeScript + bundle the browser renderer |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Run all Vitest suites (8 files, 26 tests) |
| `npm run preview` | Start the preview studio for `examples/locker-mystery` |
| `npm run validate:locker` | Strict validation of the worked example |
| `npm run inspect:locker` | Verify the example's asset manifest |
| `npm run render:locker` | Render the example at preview quality |

---

## 🎬 Showreel example — *BLOCKFRAME_CINEMATIC_SHOWREEL (Locker 14)*

A self-contained, 15-second, 7-shot vertical (9:16, 30 FPS) hallway mystery showreel demonstrating the upgraded **Cinematic Director**, shot coverage, character blocking, live `lookTargets`, mood lighting with practical light pools, enriched school-hallway props, clean door-swing reveal geometry, and mobile caption safety.

**Shot list** (from [`examples/blockframe-cinematic-showreel/storyboard.json`](examples/blockframe-cinematic-showreel/storyboard.json)):

| Shot | Time | Shot Size / Preset | Beat |
| --- | --- | --- | --- |
| SR01 | 0.0 – 2.4 s | Establishing wide · `est_corridor_depth` | Hallway depth, ceiling beams, warm Locker #14 glow, Maya & Devon separated |
| SR02 | 2.4 – 4.2 s | Clue insert · `disc_clue_insert` | Elevated push-in on the rolling yellow pencil above the caption zone |
| SR03 | 4.2 – 6.2 s | Medium 3/4 · `dlg_medium_speaker` | Maya on left third with look room toward Devon |
| SR04 | 6.2 – 8.4 s | Over-the-shoulder · `dlg_ots_right` | Layered OTS looking past Devon's shoulder edge on the same 180° axis |
| SR05 | 8.4 – 10.8 s | Door-swing reveal · `rev_door_swing` | Open-side reveal clearly showing **two** distinct pencils inside Locker #14 |
| SR06 | 10.8 – 12.8 s | Reaction close-up · `rxn_shock_push` | Fast ease-out push onto Maya's shocked expression |
| SR07 | 12.8 – 15.0 s | Two-shot pull-back · `end_resolution_pullback` | Deadpan Maya & smiling Devon closing button with explicit fade-black |

**What the showreel project contains:**

```text
examples/blockframe-cinematic-showreel/
├── README.md                            # shot list + reproduction steps
├── project.json                         # 9:16, 30 FPS, R6 default
├── storyboard.json                      # 7-shot directed storyboard
├── asset-manifest.json                  # provenance + licenses
├── characters/                          # maya.json, devon.json (R6 definitions)
├── scenes/s01-showreel.json             # directed scene with practicals + lookTargets
├── audio/                               # voiceover/dialogue/mix JSON, master.wav
├── subtitles/                           # captions.srt, captions.vtt
├── renders/BLOCKFRAME_CINEMATIC_SHOWREEL.mp4  # verified 15 s (450 frames, 540×960, yuv420p)
└── reports/                             # contact-sheet.png, before-after-comparison.png, shots/
```

**Try it locally:**

```bash
node dist/cli/index.js critique examples/blockframe-cinematic-showreel/project.json
node dist/cli/index.js qa examples/blockframe-cinematic-showreel/project.json \
  --mp4 examples/blockframe-cinematic-showreel/renders/BLOCKFRAME_CINEMATIC_SHOWREEL.mp4
node dist/cli/index.js render examples/blockframe-cinematic-showreel/project.json \
  --quality preview --out BLOCKFRAME_CINEMATIC_SHOWREEL.mp4
```

See [`examples/blockframe-cinematic-showreel/README.md`](examples/blockframe-cinematic-showreel/README.md). The earlier `examples/locker-mystery/` project manifests are also retained in-repo for backward-compatibility testing (`npm run validate:locker`).

---

## 🤖 Using BLOCKFRAME as an agent skill

BLOCKFRAME follows standard **Agent Skills** conventions: YAML frontmatter in [`SKILL.md`](SKILL.md), concise top-level operating rules, and progressive disclosure into `references/`, `workflows/`, `templates/`, and `scripts/`. No MCP server names, slash commands, or vendor lock-in are assumed.

### 1. Make the folder available to your agent

Clone the repo, then either point the agent at the folder or place it in your agent's skills directory:

```bash
git clone https://github.com/heyitssuzain/BlockFrame.git
cd BlockFrame && npm install && npm run build
```

| Agent | How to load the skill |
| --- | --- |
| **OpenCode** | Copy/symlink the repo folder into `.opencode/skills/blockframe/` (project) or `~/.config/opencode/skills/blockframe/` (global) so `SKILL.md` sits at its root, or reference the folder directly in your prompt. |
| **Claude Code** | Copy/symlink into `.claude/skills/blockframe/` (project) or `~/.claude/skills/blockframe/` (global), or point Claude at `SKILL.md` via project instructions. |
| **Codex** | Keep the folder in-repo or mounted in the workspace sandbox and reference `SKILL.md`. Verify headless Chrome/Edge and FFmpeg availability early. |
| **Generic Agent Skills** | Expose `SKILL.md` via your standard skill discovery mechanism or system context. Every script uses plain CLI arguments and exit codes (`0` pass, non-zero fail). |

> Keep project outputs inside a relative `projects/` folder. Never hardcode absolute machine paths.

### 2. Just ask

Once loaded, the agent activates BLOCKFRAME when the user asks to:

- create, script, storyboard, animate, voice, caption, preview, render, or validate a **Roblox-style blocky 3D cinematic Short** (40–55 s Shorts, 16:9 landscape, or 1:1 square);
- build procedural modular environments (`school-hallway`, `classroom`, `house-room`, `street`, `shop`, `park-outdoor`), **R6** or **R15** rigs, or deterministic Three.js camera tracks;
- synchronize narrator voiceover, character dialogue, procedural foley/music ducking, and SRT/WebVTT captions into a frame-accurate MP4.

Example prompts:

```text
Use the BLOCKFRAME skill to create a 45-second vertical Roblox-style short about a
detention slip that keeps reappearing in a different backpack. Render a 540x960 preview.

Use BLOCKFRAME to build an R15 character rig for a night-shift convenience store clerk,
then storyboard a 40s comedy short in the shop environment and export subtitles only.
```

### 3. Context-window discipline

Agents should **not** ingest all reference files at once. Load only what the current stage needs — for example:

- Planning a story → [`references/storywriting.md`](references/storywriting.md) + [`workflows/create-story.md`](workflows/create-story.md)
- Building an R6 character → [`references/r6-character-system.md`](references/r6-character-system.md) + [`references/authentic-roblox-style.md`](references/authentic-roblox-style.md)
- Fixing audio drift → [`references/audio-mixing.md`](references/audio-mixing.md) + [`workflows/fix-audio-sync.md`](workflows/fix-audio-sync.md)

The master agent contract lives in [`SKILL.md`](SKILL.md); platform notes live in [`COMPATIBILITY.md`](COMPATIBILITY.md).

---

## 📁 Repository layout

```text
BlockFrame/
├── README.md                  # you are here
├── SKILL.md                   # primary agent entrypoint (activation rules, workflow, safety contract)
├── ARCHITECTURE.md            # pipeline & module map
├── INSTALLATION.md            # prerequisites, build, optional Remotion, env config
├── COMPATIBILITY.md           # OpenCode / Claude Code / Codex / generic agents
├── RENDERING_GUIDE.md         # resolution tiers, renderers, verification sequence
├── VOICEOVER_GUIDE.md         # narrator, dialogue, TTS adapters, recording import
├── TROUBLESHOOTING.md         # symptom → fix table
├── ASSET_RIGHTS.md            # original-asset policy, licensing, voice consent
├── CHANGELOG.md               # version history
├── LICENSE                    # MIT
├── .env.example               # optional provider configuration
├── package.json               # scripts + deps (three, zod) + optional Remotion peers
├── src/
│   ├── core/                  # Zod schemas, types, PRNG, safe paths, config, logger
│   ├── engine/
│   │   ├── story/             # story generator, retention scoring, storyboard, continuity
│   │   ├── characters/        # R6/R15 rigs, 12 faces, presets, accessories, integrity checks
│   │   ├── world/             # 6 procedural environments, textures, glTF export
│   │   ├── scene/             # pure Three.js scene builder/evaluator, disposal
│   │   ├── animation/         # 15 clips, slerp blending, procedural motion, validation
│   │   ├── camera/            # cameraEngine, shotLibrary (24 presets), blockingEngine, previzAndCritique
│   │   ├── director/          # Cinematic Director shot planning & coverage engine
│   │   ├── lighting/          # 10 presets, 10 mood profiles, 4-layer rig + practical lights
│   │   ├── voiceover/         # TTS adapters, pronunciation dict, cache, retry
│   │   ├── audio/             # timeline mix, ducking, loudnorm, foley/music synth
│   │   ├── subtitles/         # SRT/VTT, word timing, safe-zone wrapping
│   │   ├── render/            # Chrome/WebGL2 CDP capture + FFmpeg encode + resume
│   │   ├── qa/                # automated QC reports
│   │   └── ai/                # OpenAI/Gemini adapters + deterministic local fallback
│   ├── orchestrator/          # create / load / validate / build / render pipeline
│   ├── preview/               # local Three.js Preview & Editing Studio server
│   ├── cli/                   # unified `blockframe` CLI
│   └── remotion/              # optional Remotion composition bridge (MainShort.tsx, Root.tsx)
├── scripts/                   # 6 standalone TS validators/tools + browser bundler
├── references/                # 28 deep technical specifications
├── workflows/                 # 20 step-by-step agent workflows
├── templates/                 # 9 starter JSON schemas/templates
├── tests/                     # 8 Vitest suites (26 tests)
├── research/                  # 5 visual reference research & gap analysis docs
└── examples/
    ├── blockframe-cinematic-showreel/ # featured 15 s v2.5 showreel + comparison
    └── locker-mystery/                # backward-compatibility test fixture
```

---

## 📚 Reference library (28 specs)

| Area | Files |
| --- | --- |
| **Story & planning** | [`storywriting.md`](references/storywriting.md) · [`storyboard-production.md`](references/storyboard-production.md) |
| **Characters & animation** | [`r6-character-system.md`](references/r6-character-system.md) · [`r15-character-system.md`](references/r15-character-system.md) · [`authentic-roblox-style.md`](references/authentic-roblox-style.md) · [`character-animation.md`](references/character-animation.md) · [`procedural-animation.md`](references/procedural-animation.md) · [`character-dialogue.md`](references/character-dialogue.md) |
| **World, camera & look** | [`world-building.md`](references/world-building.md) · [`scene-schema.md`](references/scene-schema.md) · [`cinematic-camera.md`](references/cinematic-camera.md) · [`lighting-and-atmosphere.md`](references/lighting-and-atmosphere.md) · [`physics-and-interactions.md`](references/physics-and-interactions.md) |
| **Audio & voice** | [`voiceover-system.md`](references/voiceover-system.md) · [`tts-providers.md`](references/tts-providers.md) · [`audio-mixing.md`](references/audio-mixing.md) · [`sound-design.md`](references/sound-design.md) · [`subtitles.md`](references/subtitles.md) |
| **Rendering & quality** | [`engine-architecture.md`](references/engine-architecture.md) · [`deterministic-rendering.md`](references/deterministic-rendering.md) · [`remotion-integration.md`](references/remotion-integration.md) · [`hyperframes-integration.md`](references/hyperframes-integration.md) · [`ffmpeg-rendering.md`](references/ffmpeg-rendering.md) · [`performance-optimization.md`](references/performance-optimization.md) · [`quality-control.md`](references/quality-control.md) · [`debugging.md`](references/debugging.md) |
| **Rights & assets** | [`asset-management.md`](references/asset-management.md) · [`licensing-and-attribution.md`](references/licensing-and-attribution.md) |

## 🧭 Workflow library (20 playbooks)

| Stage | Workflows |
| --- | --- |
| **Plan & cast** | [`create-complete-short.md`](workflows/create-complete-short.md) · [`create-story.md`](workflows/create-story.md) · [`create-r6-character.md`](workflows/create-r6-character.md) · [`create-r15-character.md`](workflows/create-r15-character.md) |
| **Build the scene** | [`build-environment.md`](workflows/build-environment.md) · [`create-cinematic-scene.md`](workflows/create-cinematic-scene.md) · [`animate-character.md`](workflows/animate-character.md) · [`direct-camera.md`](workflows/direct-camera.md) |
| **Voice, sound & captions** | [`generate-voiceover.md`](workflows/generate-voiceover.md) · [`import-recorded-audio.md`](workflows/import-recorded-audio.md) · [`add-character-dialogue.md`](workflows/add-character-dialogue.md) · [`add-sound-design.md`](workflows/add-sound-design.md) · [`create-subtitles.md`](workflows/create-subtitles.md) · [`fix-audio-sync.md`](workflows/fix-audio-sync.md) |
| **Review & ship** | [`render-preview.md`](workflows/render-preview.md) · [`inspect-contact-sheet.md`](workflows/inspect-contact-sheet.md) · [`fix-visual-defects.md`](workflows/fix-visual-defects.md) · [`render-final.md`](workflows/render-final.md) · [`resume-render.md`](workflows/resume-render.md) · [`export-video.md`](workflows/export-video.md) |

## 🧩 Templates (9)

Starter JSON manifests in [`templates/`](templates/): `project-template.json`, `scene-template.json`, `character-template.json`, `storyboard-template.json`, `dialogue-template.json`, `voiceover-template.json`, `audio-template.json`, `camera-template.json`, `asset-manifest-template.json`.

---

## ⚙️ Configuration

Copy [`.env.example`](.env.example) to `.env` **only if** you use external AI or TTS providers. Never commit real keys — BLOCKFRAME reads secrets strictly from `process.env` and never writes them into manifests, reports, or logs.

| Variable | Values / default | Notes |
| --- | --- | --- |
| `TTS_PROVIDER` | `local-guide` (default) · `imported` · `local-sapi` · `openai` · `elevenlabs` | Adapter used by `build-audio` / `render` when `--tts` is not passed |
| `TTS_API_KEY` / `OPENAI_API_KEY` / `ELEVENLABS_API_KEY` | — | Env-gated provider keys; never logged |
| `TTS_TIMEOUT_MS` | `20000` | Per-request TTS timeout |
| `AI_PROVIDER` | `local` (default) · `openai` · `gemini` · `anthropic` | Story generation provider (`local` = deterministic offline) |
| `AI_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY` | — | AI provider keys |
| `AI_MODEL` | provider default | Optional model override |
| `BLOCKFRAME_CHROME_PATH` | auto-detected | Override Chrome/Edge executable for headless capture |
| `BLOCKFRAME_FORCE_SWIFTSHADER` | `false` | Force software WebGL on GPU-less/low-memory hosts |

### 🎙️ Voiceover providers

| `--tts` adapter | Behavior |
| --- | --- |
| `local-guide` | Offline **silent timed guide WAVs** matched to reading speed — for blocking previews only. Marked `isPlaceholder: true`; mixed output is quiet (~-18 LUFS), as expected with silent speech stems. Never present as final voiceover. |
| `imported` | Reads your recorded WAV/MP3 files from `audio/raw/<lineId>.wav|mp3` and feeds them through the exact same alignment, mix, and caption pipeline |
| `local-sapi` | Windows offline SpeechSynthesizer (requires voice registry access outside restricted sandboxes) |
| `openai` / `elevenlabs` | Env-gated cloud TTS; requires the matching API key |

See [`VOICEOVER_GUIDE.md`](VOICEOVER_GUIDE.md) for casting sheet rules, loudness targets (-15 LUFS, -1.0 dBTP), and the fallback hierarchy.

---

## 🎞️ Rendering & quality tiers

| Pass | Resolution | Aspect | FPS | Video | Audio |
| --- | --- | --- | --- | --- | --- |
| Quick blocking (`draft`) | 540×960 | 9:16 | 30 | H.264 (`crf 26`) | AAC 128k |
| Standard preview (`preview`) | 1080×1920 | 9:16 | 30 | H.264 (`crf 21`) | AAC 192k |
| Final master (`final` / `high`) | 1440×2560 (fallback 1080×1920) | 9:16 | 30 (or 60) | H.264 High (`crf 18`) | AAC 256k / 48 kHz |

- **Built-in renderer (default):** drives a locally installed Chrome/Edge over the DevTools Protocol (no Puppeteer/Playwright download), renders deterministic Three.js WebGL2 frames, overlays synchronized subtitle text, and encodes with FFmpeg (`libx264` + `aac` 48 kHz + `yuv420p` TV range + `+faststart`). Supports `--resume` from `.frames_tmp/` and `--max-frames N` for chunking.
- **Remotion bridge (optional):** [`src/remotion/MainShort.tsx`](src/remotion/MainShort.tsx) + [`Root.tsx`](src/remotion/Root.tsx) become usable after installing the optional peer dependencies.
- If the host cannot allocate a `1440×2560` WebGL2 buffer, drop to `1080×1920` and record the actual dimensions in `reports/render-report.json`.

Details: [`RENDERING_GUIDE.md`](RENDERING_GUIDE.md) · [`references/ffmpeg-rendering.md`](references/ffmpeg-rendering.md) · [`references/remotion-integration.md`](references/remotion-integration.md).

---

## ✅ Testing & quality gates

```bash
npm test                        # 8 suites · 26 tests · all green
npm run typecheck               # strict TypeScript, no errors
npm run validate:locker         # strict backward-compatibility project check
node dist/cli/index.js critique examples/blockframe-cinematic-showreel/project.json
node dist/cli/index.js qa examples/blockframe-cinematic-showreel/project.json \
  --mp4 examples/blockframe-cinematic-showreel/renders/BLOCKFRAME_CINEMATIC_SHOWREEL.mp4
```

Covered test suites: `core.test.ts`, `story.test.ts`, `characters.test.ts`, `world-scene.test.ts`, `animation-camera.test.ts`, `cinematic-director.test.ts`, `audio-subtitles.test.ts`, `orchestrator-qa.test.ts`.

**No-fake-pass rules enforced by the skill:**

- Never report a render as complete unless the MP4 exists and passes `validate-render.ts`: `h264`, `yuv420p` TV range, 48 kHz stereo AAC, 0 unintended black frames.
- Never print or persist API keys; logs and manifests are secret-redacted.
- Never mislabel rigs: R6 has **6** body parts; R15 has **15** body parts with elbow/knee pivots and safety limits.
- Never fabricate voiceover: `local-guide` stems are flagged as placeholders and must not be shipped as final narration.
- Only original procedural assets, properly licensed imports, or consented voice recordings — see [`ASSET_RIGHTS.md`](ASSET_RIGHTS.md).

---

## 🩺 Troubleshooting (quick fixes)

| Symptom | Fix |
| --- | --- |
| Chrome CDP timeout | Install Chrome or Edge, or set `BLOCKFRAME_CHROME_PATH`; ensure local loopback (`127.0.0.1`) ports are allowed |
| Interrupted render | Re-run `render` with `--resume` to reuse frames in `.frames_tmp/` |
| Missing TTS API key | Use `--tts imported` (drop WAV/MP3 in `audio/raw/`) or `--tts local-guide` (placeholder preview only) |
| Low-memory Windows host | Render `--quality draft` or `--quality preview` at `540x960` first; optionally set `BLOCKFRAME_FORCE_SWIFTSHADER=true` |
| Black frames / floating characters / Z-fighting / audio drift | See the full table in [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md) |

---

## ⚠️ Known limitations (honest status)

- The bundled **`BLOCKFRAME_CINEMATIC_SHOWREEL.mp4` is a 15-second, 450-frame `540×960` render** produced under software WebGL (SwiftShader). `1080×1920` / `1440×2560` masters require longer render time or a hardware GPU; the engine supports them via the same CLI.
- **Remotion integration** is provided as a bridge (`src/remotion/`), but its optional peer dependencies are not pre-installed.
- **Offline Rapier physics baking** is not implemented; procedural prop keyframes are used instead.
- **AI story providers** (OpenAI / Gemini) are env-gated; offline mode uses the deterministic local generator.
- **`local-guide` narration** is silent timed placeholder audio for blocking previews — provide recorded voice (`--tts imported`) or a TTS provider for finished narration.
- The **Preview Studio** server serves a real Three.js viewport and live JSON editing, but has not been exhaustively browser-tested across all browsers.

---

## 📖 Documentation map

| Document | Contents |
| --- | --- |
| [`SKILL.md`](SKILL.md) | Primary agent entrypoint: activation, CLI workflow, determinism & safety contract |
| [`CINEMATIC_DIRECTOR.md`](CINEMATIC_DIRECTOR.md) | Shot planning, `ShotDirectorNote`, coverage planner, CLI `direct` |
| [`CAMERA_SYSTEM.md`](CAMERA_SYSTEM.md) | 14 shot sizes, 11 angles, 13 compositions, 23 movements, 11 easings, lens math |
| [`CHARACTER_BLOCKING.md`](CHARACTER_BLOCKING.md) | Grounding, facing yaw, live `lookTargets`, 180-degree continuity rules |
| [`SHOT_LIBRARY.md`](SHOT_LIBRARY.md) | 24 executable shot presets across 12 narrative categories |
| [`CINEMATIC_LIGHTING.md`](CINEMATIC_LIGHTING.md) | 10 mood profiles, 4-layer rig, practical lights, contrast calibration |
| [`VISUAL_STORYTELLING.md`](VISUAL_STORYTELLING.md) | Reveal staging, anticipation, motivated transitions, environment depth |
| [`PREVISUALIZATION.md`](PREVISUALIZATION.md) | Previz & automated camera critique workflow |
| [`CINEMATIC_QA.md`](CINEMATIC_QA.md) | Technical pass/fail gates vs. heuristic diagnostic categories |
| [`REFERENCE_RESEARCH.md`](REFERENCE_RESEARCH.md) | Index of `research/*.md` reference study & gap analysis |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Setup, compatibility, determinism, and contribution guidelines |
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Design philosophy, module map, pipeline flow, rendering strategy |
| [`INSTALLATION.md`](INSTALLATION.md) | Prerequisites, build, optional Remotion, env config, example verification |
| [`COMPATIBILITY.md`](COMPATIBILITY.md) | OpenCode, Claude Code, Codex, and generic Agent Skills notes |
| [`RENDERING_GUIDE.md`](RENDERING_GUIDE.md) | Resolution tiers, renderers, headless WebGL2 notes, verification sequence |
| [`VOICEOVER_GUIDE.md`](VOICEOVER_GUIDE.md) | Voice workflows, specs, casting rules, fallback hierarchy, sync |
| [`ASSET_RIGHTS.md`](ASSET_RIGHTS.md) | Asset provenance, licensing, voice consent, branding honesty |
| [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md) | Symptom → cause → fix manual |
| [`CHANGELOG.md`](CHANGELOG.md) | Version history |

---

## 🤝 Contributing

1. Fork the repo and create a feature branch.
2. Run `npm install && npm run build && npm test` before opening a PR.
3. Keep the determinism rules intact: seeded PRNG only, no `Math.random()` / `Date.now()` in frame evaluation, no secrets in manifests or logs, validate paths with `resolveSafePath()`.
4. If you add a reference or workflow, keep it concise and link it from [`SKILL.md`](SKILL.md) or this README.

## 📄 License

[MIT](LICENSE) © 2026 BLOCKFRAME Contributors.

BLOCKFRAME is an independent, unofficial project. *Roblox* is a trademark of Roblox Corporation; this project is not affiliated with, endorsed by, or compatible with Roblox Studio.
