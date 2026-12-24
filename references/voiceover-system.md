# Voiceover System

Narrator voiceover drives pacing, hooks, and transitions across short-form storytelling.

## Voiceover Pipeline

1. Author narration lines inside `voiceover.json` ([../templates/voiceover-template.json](../templates/voiceover-template.json)) with explicit `lineId`, `text`, `direction`, and `pronunciation`.
2. Resolve audio via [tts-providers.md](./tts-providers.md) OR ingest human recordings via [../workflows/import-recorded-audio.md](../workflows/import-recorded-audio.md).
3. Normalize every clip to **48 kHz mono PCM WAV**, trim leading/trailing dead air beyond `60 ms`, and measure exact duration with `ffprobe`.
4. Compute an RMS energy envelope (`50 Hz` sample rate = 20ms buckets) for subtle camera energy or narrator-driven cut markers.
5. Lock the resulting durations back into `storyboard.json` and `scenes/*.json`.

## Pronunciation Dictionary

Add phonetic overrides for fictional town names, acronyms, or stylized gamer terms:

```json
{
  "Oakbrick": "OHK-brik",
  "Bloxport": "BLOKS-port",
  "Mr. G": "Mister Gee",
  "AFK": "A-F-K"
}
```

## Pacing & Breath Control

- Leave **180–320 ms** between distinct narration beats.
- Leave **400–650 ms** before major reveal twists.
- Target natural conversational cadence (~145–165 words/minute) rather than sped-up robotic delivery.
