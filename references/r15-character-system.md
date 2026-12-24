# R15 Character System

Use R15 when a Short benefits from bent elbows, kneeling, seated hand-on-chin poses, dramatic pointing, or expressive shoulder shrugs while preserving classic blocky charm.

## 15-Part Hierarchy

```text
HumanoidRootPart (Y = 3.0)
└── LowerTorso (2.0 × 0.8 × 1.0)
    ├── UpperTorso (2.0 × 1.25 × 1.0)
    │   ├── Head (1.2 × 1.2 × 1.2)
    │   ├── LeftUpperArm -> LeftLowerArm -> LeftHand
    │   └── RightUpperArm -> RightLowerArm -> RightHand
    ├── LeftUpperLeg -> LeftLowerLeg -> LeftFoot
    └── RightUpperLeg -> RightLowerLeg -> RightFoot
```

## Joint Angle Safety Limits (Degrees)

| Joint | X (Pitch) | Y (Yaw) | Z (Roll) |
| --- | --- | --- | --- |
| Waist | -35 to +45 | -45 to +45 | -20 to +20 |
| Neck | -35 to +40 | -70 to +70 | -22 to +22 |
| Shoulder | -170 to +60 | -40 to +40 | -15 to +140 |
| Elbow | -135 to 0 | 0 | 0 |
| Hip | -110 to +45 | -25 to +25 | -35 to +35 |
| Knee | 0 to +135 | 0 | 0 |
| Ankle | -45 to +40 | -15 to +15 | -15 to +15 |

## R6-to-R15 Pose Compatibility

Write high-level animation clips targeting logical joints (`torso`, `head`, `leftArm`, `rightArm`, `leftLeg`, `rightLeg`). The R15 adapter distributes 60% of arm pitch to `UpperArm` and 40% to `LowerArm`, and adds a subtle natural knee bend when lifting legs.

## When to Stay on R6 vs Upgrade to R15

- **Choose R6** for fast classic comedy, large crowds, strict retro aesthetics, and fastest software WebGL frame times.
- **Choose R15** for emotional close-ups, complex object hand-offs, sports/action beats, or sitting/typing scenes where rigid limbs look stiff.
