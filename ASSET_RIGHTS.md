# Asset Rights, Licensing & Voice Consent Policy

Every deliverable generated using `roblox-cinematic-studio` must maintain clean provenance for geometry, textures, fonts, sound effects, music, and voices.

## 1. Original Geometry & Textures

- Prefer **original procedural Three.js geometry** (boxes, cylinders, extruded trims, modular facades, stud bump maps generated procedurally in code).
- Do not rip, extract, scrape, or redistribute copyrighted game assets, trademarks, brand logos, or proprietary character meshes from Roblox experiences or third-party platforms.
- If importing external GLB/glTF models, log source URL, license identifier (SPDX or CC0/CC-BY), author, and SHA-256 hash in `asset-manifest.json`. See [references/licensing-and-attribution.md](./references/licensing-and-attribution.md).

## 2. Audio, SFX & Music

- Record every music track and SFX file in `asset-manifest.json` with explicit rights status (`original`, `cc0`, `cc-by`, `licensed-commercial`).
- Never bundle copyrighted commercial songs or unverified meme audio clips without a valid license.
- Procedural foley (noise bursts, filtered clicks, synth stings) created in code counts as `original`.

## 3. Voiceover & Voice Consent Rules

- **No unauthorized voice cloning:** Do not imitate, clone, or train voice models on real people, celebrities, creators, or private individuals without explicit documented consent.
- For synthetic TTS voices, select standard licensed provider voices and retain the provider's commercial-use terms in the project notes.
- For user-recorded audio imported via [workflows/import-recorded-audio.md](./workflows/import-recorded-audio.md), record speaker consent in `asset-manifest.json`.

## 4. Branding & Trademark Honesty

- Describe rendered projects accurately as Roblox-style or blocky 3D animated Shorts.
- Do not imply official endorsement, affiliation, or engine parity with Roblox Corporation.
- Do not copy existing creators' scripts, catchphrases, or signature stories verbatim; generate original plots and characters.

## 5. Pre-Export Rights Audit

Run `scripts/inspect-assets.ts` before final export. Any asset marked `"license": "UNKNOWN"` or missing an entry must block final delivery until resolved.
