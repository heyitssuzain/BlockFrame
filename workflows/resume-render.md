# Workflow: Resume Interrupted Render

## Steps
1. Inspect `renders/chunks/` (or `frames/`) to list already written outputs.
2. Check each completed chunk with `ffprobe` to discard truncated/corrupt tail files (< expected frame count or unreadable moov atom).
3. Compute exact missing frame ranges (`startFrame..endFrame`).
4. Re-render **only** the missing chunks using identical resolution, FPS, codec, and seed.
5. Concatenate verified chunks in chronological order via FFmpeg concat demuxer (`-c copy`).
6. Re-mux `audio/master.wav` and verify final output with `scripts/validate-render.ts`.
