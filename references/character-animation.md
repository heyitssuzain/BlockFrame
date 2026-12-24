# Character Animation System

All character animations evaluate purely from timestamp `t` with smooth cubic/quintic easing and normalized clip blending.

## Built-In Clip Library

| Clip | Cycle Duration | Signature Motion |
| --- | --- | --- |
| `idle` | 3.2 s | Subtle torso bob (`±0.03`), gentle arm sway, slow head glance |
| `walk` | 0.85 s | Opposite arm/leg swing (`±30°`), double-frequency hip bob (`0.09` studs) |
| `run` | 0.52 s | Forward torso lean (`+12°`), wide swing (`±55°`), airborne lift |
| `jump` | 0.65 s | Anticipation crouch (0.12s), launch arc, landing squash |
| `land` | 0.30 s | Quick hip dip (`-0.25` studs) and recovery bounce |
| `sit` | static | Hips lowered onto chair top, legs pitched `-88°`, torso upright |
| `stand` | 0.35 s | Transition from `sit` forward lean to neutral stance |
| `wave` | 0.55 s | Right shoulder raised `-145°`, oscillating Z roll (`±22°`) |
| `point` | static | Dominant arm raised to target direction, torso twisted `10°` |
| `talk` | continuous | RMS-driven head nod, small forearm gestures, decal mouth swaps |
| `surprised` | 0.45 s | Quick recoil lean back (`-14°`), arms pop outward, `shocked` decal |
| `comedy_fall` | 0.80 s | Brief hang-time kick, rapid back-tip rotation to floor bounce |

## Deterministic Clip Blending

When two clips overlap between `[t0, t1]`, compute normalized blend weight `w = smoothstep(0, 1, (t - t0) / (t1 - t0))` and blend Euler angles using `THREE.Quaternion.slerp` so joints never spin the long way around `±180°`.

## Expression Timing Rules

- **Blink cycle:** Deterministic 120ms blink every `2.8–4.6` seconds (seeded per actor ID, never synced across two characters in the same shot).
- **Anticipation before emotion:** Change eyebrows/face decal **2–3 frames before** the body recoil hits for punchier comedic timing.
- **Speech lock:** Only swap to `talk_a`/`talk_o` when the actor's audio stem RMS envelope exceeds the noise gate (`-38 dBFS`). Return to the scene's emotional base face during pauses.
