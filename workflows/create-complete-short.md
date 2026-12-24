# Workflow: Create Complete Short

Master orchestration workflow taking an idea from prompt to verified MP4 and editable project files.

## Prerequisites
- Environment checked via [../INSTALLATION.md](../INSTALLATION.md).
- Operational rules loaded from [../SKILL.md](../SKILL.md).

## End-to-End Steps

1. **Initialize Project:** Create `projects/<slug>/` copying [../templates/project-template.json](../templates/project-template.json) and [../templates/asset-manifest-template.json](../templates/asset-manifest-template.json).
2. **Write Original Story:** Execute [create-story.md](./create-story.md). Lock recurring character profiles and story beats.
3. **Create Characters:** Execute [create-r6-character.md](./create-r6-character.md) (or [create-r15-character.md](./create-r15-character.md) for close-up articulated scenes).
4. **Produce Voiceover & Dialogue First:** Execute [generate-voiceover.md](./generate-voiceover.md) and [add-character-dialogue.md](./add-character-dialogue.md) (or [import-recorded-audio.md](./import-recorded-audio.md)). Measure real durations with `ffprobe`.
5. **Finalize Storyboard:** Lock shot start/end times to actual measured speech durations using [../templates/storyboard-template.json](../templates/storyboard-template.json).
6. **Build Environment:** Execute [build-environment.md](./build-environment.md).
7. **Assemble Scene & Blocking:** Execute [create-cinematic-scene.md](./create-cinematic-scene.md), [animate-character.md](./animate-character.md), and [direct-camera.md](./direct-camera.md).
8. **Sound Design & Music:** Execute [add-sound-design.md](./add-sound-design.md) to build `audio/master.wav`.
9. **Synchronized Captions:** Execute [create-subtitles.md](./create-subtitles.md) for SRT and WebVTT outputs.
10. **Validate Project:** Run `npx tsx scripts/validate-project.ts projects/<slug>/project.json` and `npx tsx scripts/inspect-assets.ts projects/<slug>/project.json`.
11. **Preview Render & Inspect:** Execute [render-preview.md](./render-preview.md) and [inspect-contact-sheet.md](./inspect-contact-sheet.md). Fix defects via [fix-visual-defects.md](./fix-visual-defects.md) and [fix-audio-sync.md](./fix-audio-sync.md).
12. **Final Render & Export:** Execute [render-final.md](./render-final.md) and [export-video.md](./export-video.md).

## Completion Gate
Never claim completion until `renders/final.mp4`, `subtitles/captions.srt`, `subtitles/captions.vtt`, `asset-manifest.json`, and `reports/render-report.json` all exist and pass validation.
