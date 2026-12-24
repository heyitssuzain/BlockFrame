# Audio Mixing & Mastering

Deliver mobile-ready Shorts audio that stays crisp on phone speakers and headphones alike.

## Stem Buses

| Bus | Typical Level | Processing |
| --- | --- | --- |
| `narrator` / `dialogue` | -15 LUFS integrated | High-pass 80 Hz, gentle 3:1 compression, presence boost +1.5 dB @ 3.2 kHz |
| `sfx` | -18 to -10 dB peak | Short transient punch, avoid overlapping speech peaks |
| `ambience` | -32 to -26 dB | Subtle room tone or outdoor wind bed |
| `music` | -20 dB (solo) → **-31 dB (ducked)** | High-pass 60 Hz, sidechain ducked whenever speech is active |

## Sidechain Ducking via FFmpeg

```bash
ffmpeg -y -i audio/speech_stem.wav -i audio/music_bed.wav \
  -filter_complex "[1:a][0:a]sidechaincompress=threshold=0.025:ratio=6:attack=40:release=320[ducked];[0:a][ducked]amix=inputs=2:duration=longest:dropout_transition=2,loudnorm=I=-15:TP=-1.0:LRA=9[out]" \
  -map "[out]" -ar 48000 -ac 2 -c:a pcm_s16le audio/master.wav
```

## Loudness & Peak Targets

- **Integrated Loudness:** `-14` to `-16 LUFS` (target `-15 LUFS`).
- **True Peak:** strictly `<= -1.0 dBTP`.
- **Sample Rate:** uniform `48000 Hz` across every stem before mixing.

Validate every final mix with [../scripts/validate-audio.ts](../scripts/validate-audio.ts).
