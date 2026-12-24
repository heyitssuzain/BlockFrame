# Workflow: Create R6 Character

Reference: [../references/r6-character-system.md](../references/r6-character-system.md).

## Steps
1. Copy [../templates/character-template.json](../templates/character-template.json) to `projects/<slug>/characters/<id>.json`.
2. Set `"rig": "R6"`, lock unique hex colors for `skin`, `shirt`, `pants`, and `shoes`.
3. Choose blocky hair/hat geometry and optional backpack/glasses accessory attached to `headMesh` or `torso`.
4. Confirm classic plastic PBR material tuning (`roughness: 0.38`, `metalness: 0.04`).
5. Bind `defaultFace` decal and verify expression sheet (`neutral`, `happy`, `surprised`, `angry`, `blink`, `talk_a`, `talk_o`).
6. Assert standing feet bottom equals `y = 0` in a neutral turntable frame.
7. Assign `voiceBinding` slug matching `dialogue.json` / `voiceover.json`.
