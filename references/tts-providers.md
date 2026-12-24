# TTS Provider Adapters

Never hardcode a single paid TTS vendor or embed API keys inside generated projects. Use a thin, provider-independent adapter interface.

## TypeScript Adapter Interface

```ts
export interface SynthesisRequest {
  lineId: string;
  speakerId: string;
  text: string;
  voiceId: string;
  rate?: number;
  styleHint?: string;
  outputWavPath: string;
}

export interface SynthesisResult {
  lineId: string;
  outputWavPath: string;
  durationSec: number;
  sampleRate: 48000;
  provider: string;
  isPlaceholder: boolean;
}

export interface TtsProviderAdapter {
  readonly id: string;
  isAvailable(): boolean;
  synthesize(req: SynthesisRequest): Promise<SynthesisResult>;
}
```

## Supported Provider Strategy

1. **Imported Audio Adapter (`imported`):** Always available. Reads user-supplied WAV/MP3 files from `audio/raw/`, transcodes to 48 kHz mono WAV via FFmpeg, and measures duration.
2. **External API Adapters:** Any provider configured via environment variables (`TTS_PROVIDER`, `TTS_API_KEY`). Read keys strictly from `process.env` at runtime. Never log keys or serialize them into manifests.
3. **Local Fallback Adapter (`local-guide`):** If neither credentials nor user audio are present, emit silent guide WAVs matching estimated reading durations (plus an explicit `isPlaceholder: true` flag) so blocking and preview renders can proceed honestly without pretending real voiceover was generated.

## Error Handling & Retries

- Retry transient HTTP `429`/`5xx` responses with exponential backoff (max 3 attempts).
- On `401`/`403`, stop immediately and instruct the user to verify credentials or switch to imported audio.
- Respect voice consent rules in [../ASSET_RIGHTS.md](../ASSET_RIGHTS.md): never clone real people's voices without documented authorization.
