# Cinematic Camera System

Vertical 9:16 Shorts demand intentional framing—classic widescreen rules clip characters or leave dead ceiling space if copied blindly.

## Shot Presets (9:16 Vertical Framing)

| Shot Type | FOV (°) | Typical Distance (studs) | Target Height (Y) | Usage |
| --- | --- | --- | --- | --- |
| Establishing Wide | 50 | 18–26 | 3.2 | Opens location, sets spatial layout |
| Wide Action | 48 | 12–16 | 2.8 | Full-body movement, comedy falls |
| Medium Shot | 42 | 7.5–9.5 | 3.4 | Dialogue waist-up, expressive gestures |
| Over-the-Shoulder (OTS) | 40 | 5.2–6.8 | 4.1 | Back-and-forth conversation clarity |
| Close-Up | 35 | 4.0–5.0 | 4.55 | Reaction faces, punchlines |
| Extreme Close-Up | 32 | 2.8–3.4 | 4.6 | Dramatic reveal, eye narrow |
| Low Angle Hero | 48 | 6.5–9.0 | 3.8 (cam Y=1.4) | Makes character imposing or absurd |
| High Angle / Overhead | 52 | 12–16 | 2.0 (cam Y=12) | Isolation, trap reveal, hallway chase |
| Orbit / Reveal | 44 | 8.5 | 3.8 | 35°–60° sweep around a discovery |
| Dolly Push-In | 40 | 10 → 6.5 | 4.2 | Builds tension during narration hook |

## Camera Movement & Easing

- Use **ease-in-out cubic** for smooth dolly/orbit moves.
- Use **ease-out expo** for snap punch-in comedy reactions.
- Cut on **action or dialogue syllables**, never mid-blink.
- Limit unbroken static shots to **2.5–3.5 seconds** unless building deliberate awkward comedy pause.

## 180-Degree Continuity Rule

When shooting two actors talking, keep the camera on one consistent side of the imaginary line connecting them. Crossing the line flips screen-left and screen-right positions and confuses mobile viewers.

## Subtle Handheld & Impact Shake

Use deterministic sum-of-sines noise (never `Math.random()`) scaled to `0.04` studs for subtle breathing life, or `0.22` studs decaying over `0.25s` for door slams and falls.

## Safe Headroom & Subtitle Margin

Because Shorts captions and UI sit over the lower 20% and top 12% of the frame, keep actor eyes around **35%–48% down from the top edge** of the viewport.
