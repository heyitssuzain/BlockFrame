# Workflow: Generate Voiceover

References: [../VOICEOVER_GUIDE.md](../VOICEOVER_GUIDE.md), [../references/voiceover-system.md](../references/voiceover-system.md), [../references/tts-providers.md](../references/tts-providers.md).

## Steps
1. Populate `projects/<slug>/voiceover.json` from [../templates/voiceover-template.json](../templates/voiceover-template.json).
2. Add phonetic overrides for unusual names/acronyms.
3. Check environment for configured TTS provider credentials (never print or write secret values).
4. If available, synthesize each line via the provider-agnostic adapter to `audio/tts/<lineId>.wav` at 48 kHz mono PCM.
5. If unavailable, check `audio/raw/` for user recordings ([import-recorded-audio.md](./import-recorded-audio.md)). Only emit silent timing guides if explicitly flagged as `isPlaceholder: true`.
6. Measure exact duration of every WAV with `ffprobe` and update `storyboard.json`.
