# Engine Architecture

This specification defines the Three.js WebGL2 runtime used to render Roblox-style 3D cinematic Shorts deterministically from declarative JSON.

## Coordinate System & Unit Scale

- **Handedness:** Right-handed Y-up (standard Three.js).
- **World Unit:** Use **1 Three.js unit = 1 stud** uniformly across geometry, rigs, rooms, props, and camera presets. (Convert to real-world meters only when interfacing with external physics or audio distance models using `1 stud = 0.28 m`.)
- **Ground Plane:** Floor top surface is always at `y = 0`. Characters face `-Z` by default in local rig space so look-at rotations remain predictable.

## Recommended Runtime Module Tree

```text
src/engine/
  types.ts              // Strict TypeScript interfaces matching scene-schema.md
  prng.ts               // Seeded deterministic PRNG (mulberry32)
  materials.ts          // Cached classic plastic, metal, wood, neon-trim, glass PBR presets
  textures.ts           // Procedural canvas stud bump maps, road asphalt, brick, face decals
  world/
    builder.ts          // Dispatches modular environment JSON into Three.js Groups
    rooms.ts            // Floors, walls, trims, doorways, baseboards, ceilings
    props.ts            // Desks, lockers, chairs, streetlamps, trees, cars
  characters/
    r6Rig.ts            // 6-part classic blocky rig factory
    r15Rig.ts           // 15-part articulated rig factory
    faces.ts            // Texture decal switcher for blink / talk / emotion states
  animation/
    evaluator.ts        // Pure evaluateScene(scene, timeSec, frame, fps)
    clips.ts            // Idle, walk, run, jump, sit, wave, point, talk
    procedural.ts       // Breathing, head-look, secondary swing, speech lip energy
  camera/
    director.ts         // Evaluates active shot, lens FOV, easing, rack focus, transitions
  lighting/
    rigs.ts             // Outdoor daytime/golden-hour/night + interior practical presets
  dispose.ts            // Explicit GPU geometry/material/texture cleanup
```

## Pure Evaluation Signature

```ts
export interface RenderContext {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  actors: Map<string, CharacterRig>;
  props: Map<string, THREE.Object3D>;
  lights: Map<string, THREE.Light>;
}

export function evaluateFrame(
  ctx: RenderContext,
  data: SceneData,
  frameIndex: number,
  fps: number
): void {
  const t = frameIndex / fps;
  applyLightingAtTime(ctx, data.lighting, t);
  applyActorsAtTime(ctx, data.actors, t);
  applyPropsAtTime(ctx, data.props, t);
  applyCameraAtTime(ctx.camera, data.shots, t);
}
```

## Memory & Resource Discipline

- Share `THREE.BoxGeometry` and `THREE.MeshStandardMaterial` instances via a cache keyed by quantized dimensions/color/material preset.
- Call `texture.dispose()`, `material.dispose()`, and `geometry.dispose()` when tearing down a scene between compositions.
- Always set `renderer.outputColorSpace = THREE.SRGBColorSpace` and `renderer.toneMapping = THREE.ACESFilmicToneMapping`.

## Related Specs

- [scene-schema.md](./scene-schema.md)
- [deterministic-rendering.md](./deterministic-rendering.md)
- [authentic-roblox-style.md](./authentic-roblox-style.md)
