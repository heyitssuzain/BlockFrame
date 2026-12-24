# R6 Character System

The R6 rig is the default character factory for `roblox-cinematic-studio`. Its six rigid blocky limbs produce iconic silhouettes, fast software WebGL rendering, and rock-solid pose readability on 9:16 mobile screens.

## Canonical Proportions (Studs)

| Part | Dimensions (W × H × D) | Geometry | Local Center (Standing, feet at Y=0) |
| --- | --- | --- | --- |
| `HumanoidRootPart` | 2.0 × 2.0 × 1.0 | Invisible pivot | `(0, 3.0, 0)` |
| `Torso` | 2.0 × 2.0 × 1.0 | Beveled Box (`r=0.06`) | `(0, 3.0, 0)` |
| `Head` | 1.2 dia × 1.2 tall | Beveled Cylinder | `(0, 4.6, 0)` |
| `LeftArm` | 1.0 × 2.0 × 1.0 | Beveled Box | `(-1.5, 3.0, 0)` |
| `RightArm` | 1.0 × 2.0 × 1.0 | Beveled Box | `(1.5, 3.0, 0)` |
| `LeftLeg` | 1.0 × 2.0 × 1.0 | Beveled Box | `(-0.5, 1.0, 0)` |
| `RightLeg` | 1.0 × 2.0 × 1.0 | Beveled Box | `(0.5, 1.0, 0)` |

Total standing height: **5.2 studs** (floor at `Y = 0`, top of head at `Y = 5.2`).

## Pivot-Based Joint Hierarchy

Never rotate limbs around their geometric center! Wrap each limb in a shoulder/hip/neck pivot `THREE.Group`:

```ts
// Shoulder pivot sits near top inner corner of arm
leftShoulderPivot.position.set(-1.5, 3.8, 0);
leftArmMesh.position.set(0, -0.8, 0);
leftShoulderPivot.add(leftArmMesh);

// Hip pivot sits at bottom of torso
leftHipPivot.position.set(-0.5, 2.0, 0);
leftLegMesh.position.set(0, -1.0, 0);
leftHipPivot.add(leftLegMesh);

// Neck pivot sits at top of torso
neckPivot.position.set(0, 4.0, 0);
headMesh.position.set(0, 0.6, 0);
neckPivot.add(headMesh);
```

## Character Continuity Rules

- Every recurring character lives in `characters/<id>.json` following [../templates/character-template.json](../templates/character-template.json).
- Lock `skinColor`, `shirtColor`, `pantsColor`, `hairStyle`, `accessoryIds`, and `defaultFace` across all scenes.
- Hair and hats attach as children of `headMesh` so head turns, nods, and recoil animations carry accessories naturally with zero lag.
- Held props attach to a `handSocket` child at the bottom of `rightArmMesh` (`0, -0.95, -0.35`).

## Expression Decal Plane

Attach a curved front decal plane on the head facing `-Z` (forward) using a 512×512 `CanvasTexture` cache with `polygonOffset: true`, `depthWrite: false`, and `transparent: true`. Swap instantaneously between `neutral`, `happy`, `smirk`, `surprised`, `angry`, `worried`, `blink`, `talk_a`, `talk_o`, and `shocked`.
