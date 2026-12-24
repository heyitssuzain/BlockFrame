# Workflow: Create Synchronized Subtitles

Reference: [../references/subtitles.md](../references/subtitles.md).

## Steps
1. Gather exact start/end timestamps from all placed speech stems in `audio/processed/` and `audio/tts/`.
2. Split lines at natural phrases (`<= 32 chars/line`, max 2 lines per cue).
3. Write both `subtitles/captions.srt` and `subtitles/captions.vtt` with consistent UTF-8 encoding.
4. Confirm minimum gap/overlap hygiene and verify zero cues extend past `project.durationSec`.
5. Preview caption placement on a 9:16 frame to verify safe-zone clearance (top 12%, bottom 20%, right 14%).
