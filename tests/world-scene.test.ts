import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildProceduralEnvironment, exportObject3DSummary, exportSceneToGltfJson } from '../src/engine/world/index.js';
import { buildSceneContext, evaluateSceneFrame } from '../src/engine/scene/sceneEngine.js';
import { LIGHTING_PRESETS } from '../src/engine/lighting/lightingEngine.js';
import { createCharacterFromPreset } from '../src/engine/characters/presets.js';
import { SceneSchema } from '../src/core/schemas.js';
import type { EnvironmentPreset } from '../src/core/types.js';

describe('Procedural World, Lighting & Scene Engine', () => {
  it('builds all 6 environment presets deterministically with collision boxes', () => {
    const presets: EnvironmentPreset[] = [
      'school-hallway', 'classroom', 'house-room', 'street', 'shop', 'park-outdoor',
    ];
    for (const preset of presets) {
      const a = buildProceduralEnvironment({ preset, dimensions: { width: 20, height: 11, depth: 36 }, floorY: 0, removableWalls: ['wall_south'], modules: [] }, [], 777);
      const b = buildProceduralEnvironment({ preset, dimensions: { width: 20, height: 11, depth: 36 }, floorY: 0, removableWalls: ['wall_south'], modules: [] }, [], 777);
      expect(a.colliders.length).toBeGreaterThan(0);
      expect(exportObject3DSummary(a.group)).toEqual(exportObject3DSummary(b.group));
      a.dispose();
      b.dispose();
    }
  });

  it('defines all 10 required lighting presets', () => {
    expect(Object.keys(LIGHTING_PRESETS).sort()).toEqual([
      'daylight', 'dramatic-spotlight', 'horror', 'interior-warm', 'mystery', 'night', 'school-interior', 'soft-studio', 'street', 'sunset',
    ]);
  });

  it('evaluates scene frames deterministically and exports glTF 2.0 JSON', async () => {
    const sceneSpec = SceneSchema.parse({
      sceneId: 'test-scene',
      seed: 101,
      fps: 30,
      durationSec: 4,
      environment: {
        preset: 'school-hallway',
        dimensions: { width: 10, height: 11, depth: 32 },
        modules: [{ type: 'locker-bay', count: 3, side: 'west', startZ: -8 }],
      },
      lighting: { preset: 'mystery' },
      actors: [
        {
          actorId: 'maya',
          rig: 'R15',
          spawn: { position: [0, 0, -2], rotationY: 180 },
          clips: [{ clip: 'walk', startSec: 0, endSec: 4, targetPosition: [0, 0, 2] }],
        },
      ],
      props: [
        {
          propId: 'locker-14',
          type: 'hero-locker',
          position: [-3.8, 0, -2],
          rotationY: 90,
          keyframes: [
            { t: 0, doorOpenAngle: 0 },
            { t: 4, doorOpenAngle: 90 },
          ],
        },
      ],
      shots: [
        {
          id: 's1',
          startSec: 0,
          endSec: 4,
          positionKeyframes: [{ t: 0, value: [0, 4, 8] }, { t: 4, value: [0, 4, 5] }],
          targetKeyframes: [{ t: 0, value: [0, 3, -2] }, { t: 4, value: [0, 3, 2] }],
        },
      ],
    });

    const chars = new Map([['maya', createCharacterFromPreset('maya', { rig: 'R15' })]]);
    const ctx = buildSceneContext(sceneSpec, chars, { quality: 'preview' });
    const cam0 = evaluateSceneFrame(ctx, 0, 30);
    const cam60 = evaluateSceneFrame(ctx, 60, 30);
    expect(cam0.position[2]).toBeGreaterThan(cam60.position[2]);
    expect(ctx.actors.get('maya')?.rigType).toBe('R15');
    expect(Math.abs(ctx.environment.interactivePivots.get('locker-14')?.rotation.y ?? 0)).toBeGreaterThan(0);

    const tmpOut = path.join(os.tmpdir(), `bf-gltf-test-${Date.now()}.gltf`);
    await exportSceneToGltfJson(ctx.scene, tmpOut);
    const gltf = JSON.parse(fs.readFileSync(tmpOut, 'utf8')) as { asset?: { version?: string } };
    expect(gltf.asset?.version).toBe('2.0');
    fs.unlinkSync(tmpOut);
    ctx.dispose();
  });
});
