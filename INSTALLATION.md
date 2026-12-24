# Installation Guide (BLOCKFRAME Ultimate v2.0.0)

## 1. Prerequisites

| Tool | Requirement | Purpose |
| --- | --- | --- |
| Node.js | `20.x+` (tested on `v26.8.1`) | Runtime, TypeScript build, CLI, Vitest |
| npm | `9.x+` | Package management |
| FFmpeg & ffprobe | `6.x+` (tested on `9.0.2`) | Audio mixing, ducking, MP4 encoding, QC validation |
| Chrome or Edge | Installed locally | Headless WebGL2 frame capture (no Puppeteer/Playwright download needed!) |

## 2. Install & Build

From `BLOCKFRAME-ROBLOX-CINEMATIC-SKILL/BLOCKFRAME-ROBLOX-CINEMATIC-SKILL/`:

```bash
npm install
npm run build
npm test
node dist/cli/index.js doctor
```

## 3. Optional Remotion Peer Dependencies

If you want to render via Remotion (`src/remotion/MainShort.tsx`) in addition to the built-in Chrome WebGL2 + FFmpeg renderer:

```bash
npm install --save-optional remotion @remotion/cli @remotion/three @react-three/fiber react react-dom
```

## 4. Environment Configuration (Optional)

Copy `.env.example` to `.env` if using external AI or TTS providers (never commit real keys):

- `TTS_PROVIDER`: `local-guide` (default), `imported`, `local-sapi`, `openai`, `elevenlabs`
- `TTS_API_KEY` / `OPENAI_API_KEY` / `ELEVENLABS_API_KEY`
- `AI_PROVIDER`: `local` (default), `openai`, `gemini`
- `AI_API_KEY` / `OPENAI_API_KEY` / `GEMINI_API_KEY`
- `BLOCKFRAME_CHROME_PATH`: optional path override for Chrome/Edge binary

## 5. Verify Included Example (`examples/locker-mystery/`)

```bash
npx tsx scripts/validate-project.ts examples/locker-mystery/project.json --strict
npx tsx scripts/inspect-assets.ts examples/locker-mystery/asset-manifest.json
node dist/cli/index.js qa examples/locker-mystery/project.json
```

> **Note:** Previous v1.0.0 documentation erroneously passed `project.json` to `scripts/inspect-assets.ts`. Pass `asset-manifest.json` directly (or a `project.json` that contains `"assetManifestRef"`).
