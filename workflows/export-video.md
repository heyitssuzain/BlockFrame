# Workflow: Export Video & Editable Project

## Required Deliverable Bundle
Confirm all files exist inside `projects/<slug>/export/`:
- `final.mp4` (verified H.264/AAC, faststart)
- `clean.mp4` (un-captioned master, optional but recommended)
- `project.json` and `storyboard.json`
- `scenes/*.json` and `characters/*.json`
- `audio/master.wav` + speech stems
- `subtitles/captions.srt` and `subtitles/captions.vtt`
- `asset-manifest.json` (zero `UNKNOWN` licenses)
- `reports/contact-sheet.png`
- `reports/render-report.json` (exact `ffprobe` output, timestamp, resolution, FPS, loudness summary, placeholder-audio status)

Verify zero secrets or `.env` files are copied into the export folder.
