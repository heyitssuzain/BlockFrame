# Sound Design & Music Integration

Thoughtful foley turns silent 3D boxes into tactile, comedic scenes.

## Frame-Locked SFX Categories

- **Movement:** Plastic/sneaker footsteps locked to walk-cycle down-beats (`sin(w) === ±1`), jump whoosh, landing thud.
- **Props & Environment:** Locker metal clang, wooden door creak/slam, desk bump, chair scrape, backpack zip, paper rustle.
- **Comedy & Reveals:** Subtle record-scratch stop, soft pop/boing, suspense drone swell, low brass sting, chime ding.
- **Ambience Beds:** Light school hallway hum, distant suburban birds, soft night crickets, quiet diner murmur.

## Music Integration Rules

1. Match track mood and tempo to story beats—drop music out completely for `0.4–1.0s` right before a punchline or dramatic reveal.
2. Fade music smoothly (`0.3–0.8s`) on transitions instead of harsh sample cuts.
3. Duck music **10–14 dB** beneath active speech via [audio-mixing.md](./audio-mixing.md).
4. Record every SFX and music source license in `asset-manifest.json` ([licensing-and-attribution.md](./licensing-and-attribution.md)).
