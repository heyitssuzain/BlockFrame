# Character Dialogue

Multi-speaker Shorts feel alive when each character sounds distinct and reacts to other speakers on-screen.

## Casting Sheet Structure

Assign every speaking character in `dialogue.json` ([../templates/dialogue-template.json](../templates/dialogue-template.json)):

- Distinct pitch/register and energy profile so mobile viewers instantly differentiate speakers even without staring at subtitles.
- Consistent `voiceRef` mapped inside the active TTS adapter config (or dedicated recording folder `audio/raw/<speakerId>/`).
- Character-specific verbal pacing (e.g., calm deadpan narrator vs quick energetic friend).

## Turn-Taking & Reaction Beats

- **Default gap between speakers:** `120–240 ms`.
- **Interruption / comedic overlap:** `-80 ms` (use sparingly so captions stay readable).
- **Awkward silence punchline:** `550–900 ms` paired with a subtle camera hold and blink.
- Trigger listener head turns and reaction decals (`surprised`, `worried`, `smirk`) **0.15s before** the speaker finishes a key reveal word.

## Lip/Face Synchronization

Classic Roblox-style heads swap 2D decals cleanly based on measured speech energy:

- `RMS < -38 dBFS` → current emotional resting face.
- `-38 dBFS <= RMS < -24 dBFS` → `talk_half` or `talk_o`.
- `RMS >= -24 dBFS` → `talk_open` / `talk_a`.
- Debounce switches to minimum `3` frames (`100ms` at 30 FPS) so mouths don't strobe rapidly.
