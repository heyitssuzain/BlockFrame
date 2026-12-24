# Workflow: Animate Character

References: [../references/character-animation.md](../references/character-animation.md), [../references/procedural-animation.md](../references/procedural-animation.md).

## Steps
1. Align root motion paths so characters move between believable floor coordinates without passing through walls or furniture.
2. Layer built-in clips (`idle`, `walk`, `run`, `jump`, `land`, `sit`, `stand`, `wave`, `point`, `talk`, `surprised`).
3. Set `blendIn` (`0.12–0.25s`) for smooth quaternion slerp transitions.
4. Schedule seeded blinks (every `2.8–4.6s`, staggered per character).
5. Trigger expression changes 2–3 frames before peak physical recoil.
6. Bind speaking actors' RMS energy envelopes to `talk_a` / `talk_o` decal swaps.
7. Verify feet remain grounded at `y = 0` during idle/walk contacts.
