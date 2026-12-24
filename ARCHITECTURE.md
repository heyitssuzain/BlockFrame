# System Architecture (BLOCKFRAME Ultimate)

## Design Philosophy

BLOCKFRAME separates **narrative data**, **procedural 3D scene construction**, **audio synthesis/mixing**, **subtitle generation**, and **frame-accurate encoding** into strictly typed, independently testable TypeScript modules. Every random decision uses a seeded PRNG (`mulberry32`), and frame evaluation is a pure function of `(sceneData, timeSeconds, frameIndex, fps)`.

> **Honesty notice:** BLOCKFRAME is a custom procedural Three.js 3D production system inspired by classic blocky aesthetics. It is not the official Roblox engine and is not compatible with Roblox Studio's proprietary runtime.

## Target Modular Architecture (`src/`)

```text
src/
  core/                 # Shared Zod schemas, TypeScript types, PRNG, safe paths, config, logger
  engine/
    story/              # A. Story Engine (premise, hooks, acts, dialogue, pacing, continuity)
    characters/         # C. Character Generator (R6 & R15 rigs, faces, accessories, presets)
    world/              # D. Procedural Environment Generator (modular rooms, streets, props, GLTF)
    scene/              # E. 3D Scene Engine (Three.js builder, evaluator, disposal, seeds)
    animation/          # F. Animation Engine (clips, slerp blending, procedural motion, validation)
    camera/             # G. Cinematography Engine (shots, transitions, shake, presets, timelines)
    lighting/           # H. Lighting & Materials Engine (10 presets, PBR plastic/metal/glass, tiers)
    voiceover/          # I. Voiceover Engine (TTS adapters, local/import, caching, retry, dict)
    audio/              # J. Audio & Sound Design Engine (timeline, ducking, FFmpeg mix, foley synth)
    subtitles/          # K. Subtitle Engine (SRT/VTT, word timing, wrapping, safe-zone validation)
    render/             # L. Video Rendering Engine (Remotion adapter, Chrome/WebGL2 + FFmpeg pipe)
    qa/                 # M. QA Engine (project/scene/rig/media/audio/subtitle checks, JSON reports)
    ai/                 # AI Provider Interface (OpenAI/Gemini/Anthropic env adapters + local fallback)
  orchestrator/         # B. Project Orchestrator (create, load, validate, build, render pipeline)
  preview/              # Visual Preview & Editing Server (Three.js viewport + project JSON editor)
  cli/                  # Unified CLI (`blockframe`)
  remotion/             # Remotion composition bridge (optional when Remotion packages installed)
  index.ts              # Public library exports
```

## Pipeline Flow

```text
[Natural-Language Prompt / CLI Args]
        |
        v
[A. Story Engine + AI Adapter (or deterministic local generator)]
        |---> story.json + storyboard.json
        v
[B. Project Orchestrator] ---> project.json + characters/*.json + scenes/*.json
        |
        v
[I. Voiceover Engine (imported / local / TTS adapter)] ---> audio/tts/*.wav (measured via ffprobe)
        |
        v
[J. Audio Engine (foley, ambience, music, ducking, loudnorm)] ---> audio/processed/master.wav
        |
        v
[K. Subtitle Engine] ---> subtitles/captions.srt + subtitles/captions.vtt
        |
        v
[C-H. Procedural Three.js 3D Engine (R6/R15, World, Lighting, Animation, Camera)]
        |
        v
[L. Video Renderer (Remotion or Chrome WebGL2 Frame Capture + FFmpeg H.264/AAC)]
        |---> renders/clean.mp4 + renders/final.mp4 (faststart, yuv420p, 48kHz AAC)
        v
[M. QA Engine + Contact Sheet + ffprobe + EBU R128 + Black-Frame Scan]
        |---> reports/qc-report.json + reports/render-report.json + reports/contact-sheet.png
```

## Rendering Strategy on Windows

1. **Primary Renderer — Remotion (`src/remotion/`):** Uses `@remotion/three` / `useCurrentFrame()` when Remotion dependencies are installed.
2. **Built-In Headless WebGL2 Capture Renderer (`src/engine/render/chromeCapture.ts`):** Uses the locally installed Chrome/Edge binary via CDP (zero extra browser download!) to render deterministic Three.js WebGL2 frames (with optional SwiftShader fallback on GPU-less hosts), overlays synchronized subtitle text, and encodes via FFmpeg (`libx264` + `aac` 48 kHz + `yuv420p` + `+faststart`).
3. **HyperFrames (Optional):** External adapter only; never a mandatory dependency.

## Security & Determinism Rules

- All project-relative paths are validated via `resolveSafePath()` to prevent directory traversal (`..`).
- API keys are read strictly from `process.env` and never logged or written to project manifests.
- Story/project JSON is validated by strict Zod schemas and never executed as shell commands or arbitrary code.
- Randomness uses `mulberry32(seed)`; frame evaluation is pure with respect to `(sceneData, timeSec, frameIndex, fps)`.
