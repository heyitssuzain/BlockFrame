# Workflow: Add Character Dialogue

Reference: [../references/character-dialogue.md](../references/character-dialogue.md).

## Steps
1. Populate `projects/<slug>/dialogue.json` using [../templates/dialogue-template.json](../templates/dialogue-template.json).
2. Map each `speakerId` to a distinct voice profile (never clone real people without authorization).
3. Synthesize or import each line to `audio/tts/<lineId>.wav` (48 kHz mono).
4. Trim silence beyond 60 ms at edges, apply `120–240 ms` turn-taking pauses (or intentional comedic pauses).
5. Extract 20ms RMS envelopes to drive `talk_a`/`talk_o` face decal switching.
6. Verify speaker reaction look-targets trigger 0.15s before turn handoffs.
