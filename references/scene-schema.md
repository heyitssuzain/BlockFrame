# Scene Schema Specification

All scenes in `roblox-cinematic-studio` are defined by declarative JSON conforming to this contract. See [../templates/scene-template.json](../templates/scene-template.json) for a ready-to-edit starter.

## Top-Level Structure

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `schemaVersion` | string | yes | Semantic version (`"1.0.0"`) |
| `sceneId` | string | yes | Unique slug matching filename (e.g., `"hallway-intro"`) |
| `seed` | integer | yes | Deterministic PRNG seed for procedural placement |
| `fps` | integer | yes | `30` or `60` |
| `durationSec` | number | yes | Total scene duration locked to audio timing |
| `environment` | object | yes | Modular environment preset, bounds, and props |
| `lighting` | object | yes | Key/fill/rim/skybox mood and shadow configuration |
| `actors` | array | yes | References to `characters/<id>.json` plus initial transforms and animation tracks |
| `props` | array | no | Interactive or static props with optional baked physics tracks |
| `shots` | array | yes | Ordered non-overlapping camera shots spanning `0..durationSec` |
| `audioCues` | array | no | Scene-local SFX and ambience triggers |

## Shot Interval Invariants

- Shots MUST cover `[0, durationSec]` without unintended gaps.
- Every shot defines `id`, `startSec`, `endSec`, `type`, `fov`, `positionKeyframes`, `targetKeyframes`, and `easing`.
- `startSec < endSec` is strictly enforced by [../scripts/validate-project.ts](../scripts/validate-project.ts).

## Actor Track Entry

```json
{
  "actorId": "maya",
  "characterRef": "characters/maya.json",
  "rig": "R6",
  "spawn": { "position": [0, 0, 4], "rotationY": 0 },
  "clips": [
    { "clip": "walk", "startSec": 0.0, "endSec": 2.4, "speed": 1.0, "blendIn": 0.15 },
    { "clip": "idle", "startSec": 2.4, "endSec": 4.0, "blendIn": 0.2 }
  ],
  "expressions": [
    { "atSec": 0.0, "face": "neutral" },
    { "atSec": 2.5, "face": "surprised" }
  ],
  "lookTargets": [
    { "startSec": 2.2, "endSec": 4.0, "targetActorId": "locker_14" }
  ]
}
```

## Validation Checklist

1. Every `characterRef` resolves to an existing JSON file inside the project.
2. Every `durationSec` is positive and matches `storyboard.json`.
3. No actor transform contains `NaN`, `Infinity`, or missing numeric array elements.
4. All asset references appear in `asset-manifest.json`.
