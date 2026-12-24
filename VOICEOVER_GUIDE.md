# Voiceover & Dialogue Production Guide

Voiceover is a **first-class, audio-first** stage in `roblox-cinematic-studio`. Scene timing, camera cuts, mouth/face swaps, and captions lock to real measured speech durations.

## Supported Voice Workflows

1. **Narrator Voiceover:** Single consistent storyteller track driving hooks, transitions, and comedic timing. See [references/voiceover-system.md](./references/voiceover-system.md).
2. **Multi-Speaker Character Dialogue:** Distinct voice profiles per character with turn-taking, overlap control, and reaction pauses. See [references/character-dialogue.md](./references/character-dialogue.md).
3. **Provider-Agnostic TTS Synthesis:** Pluggable adapter interface supporting any user-chosen API without vendor lock-in. See [references/tts-providers.md](./references/tts-providers.md).
4. **User-Recorded WAV/MP3 Import:** Zero-API-key workflow ingesting human voice recordings directly into the exact same alignment and caption pipeline. See [workflows/import-recorded-audio.md](./workflows/import-recorded-audio.md).

## Standard Voice Specifications

| Property | Target |
| --- | --- |
| Working Format | Uncompressed PCM WAV |
| Sample Rate | 48,000 Hz (48 kHz) |
| Channels | Mono for dialogue/VO, Stereo for final mix |
| Bit Depth | 16-bit or 24-bit |
| Dialogue Integrated Loudness | -15 LUFS (±1 LU) |
| True Peak Ceiling | -1.0 dBTP |
| Noise Floor | Below -55 dBFS |

## Voice Casting Sheet Rules

Define every speaker once in `dialogue.json` or `voiceover.json` using [templates/dialogue-template.json](./templates/dialogue-template.json) and [templates/voiceover-template.json](./templates/voiceover-template.json):

- `speakerId`: stable slug matching character ID (e.g., `narrator`, `maya`, `devon`).
- `role`: narrator, protagonist, comic-relief, teacher, antagonist.
- `delivery`: pace, energy, pitch hint, and emotional register.
- `providerVoiceId`: resolved dynamically via adapter config (never embed API keys).
- `pronunciation`: phonetic overrides for made-up town names, acronyms, or slang.

## Fallback Hierarchy When Credentials Are Missing

1. Check for user-recorded files in `audio/raw/`.
2. If none exist and no TTS credentials are set, generate **silent timed placeholder guides** matching estimated reading speed (2.5 words/sec) ONLY for blocking previews—label them clearly as `GUIDE_ONLY` in `reports/render-report.json` and never claim final voiceover is complete.
3. Ask the user to either configure their chosen TTS provider externally or drop recorded WAV/MP3 files into `audio/raw/`.

## Synchronizing With Animation & Subtitles

- Measure every stem's exact duration with `ffprobe`.
- Compute speech-energy envelopes (10–20 ms RMS windows) to drive classic blocky talk-face decal swaps or jaw offsets.
- Generate word- or phrase-locked SRT and WebVTT captions following [references/subtitles.md](./references/subtitles.md).
- Mix and duck music beneath active speech using [references/audio-mixing.md](./references/audio-mixing.md).
