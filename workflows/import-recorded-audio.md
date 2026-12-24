# Workflow: Import Recorded Audio

Zero-API-key workflow for human-recorded voiceover or dialogue.

## Steps
1. Place original WAV/MP3 recordings inside `projects/<slug>/audio/raw/`. **Never overwrite raw files.**
2. Record speaker consent in `asset-manifest.json` (`license: "user-recorded-consented"`).
3. Convert and normalize each clip into `audio/processed/`:
   ```bash
   ffmpeg -y -i audio/raw/line_01.mp3 -af "highpass=f=80,silenceremove=start_periods=1:start_threshold=-48dB,loudnorm=I=-15:TP=-1.0:LRA=9" \
     -ar 48000 -ac 1 -c:a pcm_s16le audio/processed/line_01.wav
   ```
4. Probe exact durations via `ffprobe` and bind them into `dialogue.json`, `voiceover.json`, and `storyboard.json`.
5. Run [create-subtitles.md](./create-subtitles.md) using the finalized timing offsets.
