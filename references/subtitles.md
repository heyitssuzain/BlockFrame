# Subtitles & Synchronized Captions

Vertical Shorts captions must be legible on small screens, synchronized to speech within `±1–2` frames, and kept clear of platform interface overlays.

## Dual Output Formats

Always export **both**:

1. `subtitles/captions.srt` — universal player/editor format.
2. `subtitles/captions.vtt` — WebVTT format with optional cue styling and speaker tags.

## Formatting Rules for 9:16 Vertical Video

- Max **32 characters per line**, max **2 lines per cue** (or crisp 1–4 word punchy groups when pacing calls for kinetic Shorts captions).
- Break lines at natural phrase boundaries—never strand single articles (`"a"`, `"the"`) or split hyphenated words awkwardly.
- Minimum cue duration: `0.6s` (unless a quick single-word exclamation).
- **Safe Zone:** Top >= `12%`, Bottom >= `20%`, Left/Right >= `10%`.

## Example WebVTT

```vtt
WEBVTT

00:00:00.120 --> 00:00:01.840
<v Narrator>Locker fourteen wasn't supposed
to rattle during third period.

00:00:01.960 --> 00:00:03.220
<v Maya>Wait. Did you hear that?
```

## Burn-In vs Sidecar

- Keep a clean un-captioned master (`renders/clean.mp4`) alongside any burned-in export (`renders/final.mp4`) so edits never force a 3D re-render.
- When burning in captions via Remotion, render crisp high-contrast sans-serif type with subtle dark stroke/shadow (never harsh neon borders).
