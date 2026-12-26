import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  applyCameraToThree,
  applyEasing,
  computeAxisSide,
  computeFacingYawDeg,
  computeFramingDistance,
  computeHorizontalFovDeg,
  critiqueAndRefineScene,
  directScene,
  evaluateCameraAtTime,
  evaluateSceneCinematography,
  fovToFocalLengthMm,
  focalLengthMmToFov,
  generateCameraMotionKeyframes,
  listShotPresets,
  planCoverageForBeat,
  planSceneBlocking,
  validateSceneBlockingAndContinuity,
} from '../src/index.js';
import { SceneSchema } from '../src/core/schemas.js';
import { buildCharacterRig } from '../src/engine/characters/characterBuilder.js';
import { createCharacterFromPreset } from '../src/engine/characters/presets.js';
import { evaluateActorAtTime } from '../src/engine/animation/animationEngine.js';
import { buildSceneContext, evaluateSceneFrame } from '../src/engine/scene/sceneEngine.js';
import { applyLightingToScene, generatePracticalLightsForEnvironment } from '../src/engine/lighting/lightingEngine.js';

describe('Cinematic Director & Upgraded Cinematography Engine', () => {
  it('supports extended easing curves (cubicBezier, smoothDamp, spring) deterministically', () => {
    for (const ease of ['easeInQuad', 'easeOutQuad', 'cubicBezier', 'smoothDamp', 'spring'] as const) {
      expect(applyEasing(0, ease)).toBeCloseTo(0, 4);
      expect(applyEasing(1, ease)).toBeCloseTo(1, 4);
      const mid = applyEasing(0.5, ease);
      expect(mid).toBeGreaterThan(0);
      expect(mid).toBeLessThanOrEqual(1.2);
    }
  });

  it('computes accurate vertical 9:16 lens metrics and framing distances', () => {
    const hFov = computeHorizontalFovDeg(44, 9 / 16);
    expect(hFov).toBeGreaterThan(24);
    expect(hFov).toBeLessThan(28);
    const mm = fovToFocalLengthMm(44);
    expect(focalLengthMmToFov(mm)).toBeCloseTo(44, 0);
    const dist = computeFramingDistance(5.2, 44, 0.56);
    expect(dist).toBeGreaterThan(9);
    expect(dist).toBeLessThan(14);
  });

  it('generates smooth motion keyframes for dolly, arc, orbit, crane, whip-pan, and static', () => {
    const movements = ['static', 'dolly-in', 'dolly-out', 'track-right', 'crane-down', 'arc', 'orbit', 'whip-pan', 'ots-drift'] as const;
    for (const m of movements) {
      const kfs = generateCameraMotionKeyframes({
        movement: m,
        startSec: 0,
        endSec: 3,
        basePos: [1, 4, 8],
        baseTarget: [0, 3.2, -2],
        amount: 2.0,
      });
      expect(kfs.positionKeyframes.length).toBeGreaterThanOrEqual(2);
      expect(kfs.targetKeyframes.length).toBeGreaterThanOrEqual(2);
      if (m === 'orbit' || m === 'arc') {
        expect(kfs.positionKeyframes.length).toBe(5);
      }
      if (m === 'whip-pan') {
        expect(kfs.rollKeyframes?.length).toBe(3);
      }
    }
  });

  it('provides executable shot presets across all 12 narrative categories', () => {
    const all = listShotPresets();
    expect(all.length).toBeGreaterThanOrEqual(20);
    const categories = new Set(all.map((p) => p.category));
    for (const cat of ['establishing', 'introduction', 'dialogue', 'reaction', 'suspense', 'discovery', 'mystery', 'comedy', 'emotional', 'action', 'reveal', 'ending']) {
      expect(categories.has(cat as never)).toBe(true);
    }
    const shot = all[0].buildShot({
      id: 'T1',
      startSec: 0,
      endSec: 3,
      subjectPos: [-1.4, 0, -2.5],
      partnerPos: [1.5, 0, -2.2],
      propPos: [-3.5, 0.2, -2.4],
    });
    expect(shot.positionKeyframes.length).toBeGreaterThanOrEqual(2);
    expect(shot.shotSize).toBeTruthy();
  });

  it('plans grounded character blocking, facing yaw, and 180-degree axis consistency', () => {
    const actors = [
      { actorId: 'maya', rig: 'R6' as const, spawn: { position: [0, 0, -2] as [number, number, number], rotationY: 0 }, clips: [], expressions: [], lookTargets: [] },
      { actorId: 'devon', rig: 'R6' as const, spawn: { position: [0, 0, -2] as [number, number, number], rotationY: 0 }, clips: [], expressions: [], lookTargets: [] },
    ];
    const plans = planSceneBlocking(actors, 'conversation');
    expect(plans.length).toBe(2);
    expect(plans[0].screenSide).toBe('left');
    expect(plans[1].screenSide).toBe('right');
    expect(plans[0].distanceToPartner).toBeGreaterThan(2.5);

    const yawToRight = computeFacingYawDeg([0, 0, 0], [3, 0, 0]);
    expect(yawToRight).toBeCloseTo(-90, 0);

    const sideA = computeAxisSide([0, 4, 8], [-1.5, 0, -2], [1.5, 0, -2]);
    const sideB = computeAxisSide([2, 4, 6], [-1.5, 0, -2], [1.5, 0, -2]);
    expect(sideA).toBe(sideB);
  });

  it('honors actor lookTargets dynamically during animation evaluation', () => {
    const mayaSpec = createCharacterFromPreset('maya', { rig: 'R6' });
    const rig = buildCharacterRig(mayaSpec);
    const actor = {
      actorId: 'maya',
      rig: 'R6' as const,
      spawn: { position: [0, 0, 0] as [number, number, number], rotationY: 180 },
      clips: [{ clip: 'idle' as const, startSec: 0, endSec: 4, speed: 1, blendIn: 0.1, blendOut: 0.1 }],
      expressions: [],
      lookTargets: [{ startSec: 0, endSec: 4, targetId: 'clue' }],
    };
    const lookMap = new Map<string, [number, number, number]>([['clue', [-4, 4.4, 2]]]);
    const pose = evaluateActorAtTime(rig, actor, 1.5, 'neutral', 101, lookMap);
    expect(Math.abs(pose.head.y)).toBeGreaterThan(8);
    rig.dispose();
  });

  it('directs a scene with multi-shot coverage, practical lights, director notes, and auto-critique', () => {
    const baseScene = SceneSchema.parse({
      schemaVersion: '1.0.0',
      sceneId: 'dir-test',
      seed: 77,
      fps: 30,
      durationSec: 12,
      environment: {
        preset: 'school-hallway',
        dimensions: { width: 10, height: 11, depth: 44 },
        floorY: 0,
        removableWalls: ['wall_south'],
        modules: [{ type: 'locker-bay', count: 5, side: 'west', color: '#456896', startZ: -14 }],
      },
      lighting: { preset: 'mystery', exposure: 1.06 },
      actors: [
        { actorId: 'maya', rig: 'R6', spawn: { position: [-1.4, 0, -2.5], rotationY: 165 }, clips: [], expressions: [], lookTargets: [] },
        { actorId: 'devon', rig: 'R6', spawn: { position: [1.6, 0, -2.2], rotationY: -160 }, clips: [], expressions: [], lookTargets: [] },
      ],
      props: [{ propId: 'locker-14', type: 'hero-locker', position: [-3.75, 0, -2.5], rotationY: 90, interactive: true }],
      shots: [
        {
          id: 'S_BAD',
          startSec: 0,
          endSec: 12,
          type: 'medium',
          fov: 40,
          easing: 'linear',
          positionKeyframes: [
            { t: 0, value: [0, 4.2, 8] },
            { t: 12, value: [0, 4.2, 4] },
          ],
          targetKeyframes: [
            { t: 0, value: [0, 3.5, -2.5] },
            { t: 12, value: [0, 3.5, -2.5] },
          ],
        },
      ],
      audioCues: [],
    });

    const { directedScene, plan } = directScene(baseScene, {
      genre: 'mystery',
      coveragePattern: 'mystery-reveal',
      reblockActors: true,
    });
    expect(plan.shots.length).toBeGreaterThanOrEqual(4);
    expect(directedScene.lighting.practicalLights?.length).toBeGreaterThan(0);
    expect(directedScene.actors[0].lookTargets.length).toBeGreaterThan(0);
    expect(directedScene.shots[0].directorNote?.audienceFocus).toBeTruthy();

    // Ensure coverage helper works across patterns
    expect(planCoverageForBeat('conversation', 12, true, false).length).toBe(4);
    expect(planCoverageForBeat('comedy', 8, true, true).length).toBe(3);

    // Run critique & refinement loop on intentionally bad linear shot
    const crit = critiqueAndRefineScene(baseScene);
    expect(crit.before.warningCount).toBeGreaterThan(0);
    expect(crit.revisionsApplied.some((r) => r.includes('easeInOutCubic'))).toBe(true);

    // Evaluate directed scene & lighting rig
    const dirCrit = evaluateSceneCinematography(directedScene);
    expect(dirCrit.technicalPassed).toBe(true);
    expect(dirCrit.disclaimer).toContain('NOT objective proof');

    const testScene = new THREE.Scene();
    const lRig = applyLightingToScene(testScene, directedScene.lighting, 'preview');
    expect(lRig.practicalLights.length).toBe(generatePracticalLightsForEnvironment('school-hallway', 'mysterious').length);
    expect(lRig.fillLight).toBeDefined();

    // Verify scene frame evaluation applies camera roll safely
    const ctx = buildSceneContext(directedScene, new Map(), { aspect: 9 / 16, quality: 'draft' });
    const camState = evaluateSceneFrame(ctx, 15, 30);
    expect(camState.shotId).toBeTruthy();
    const blockingIssues = validateSceneBlockingAndContinuity(
      directedScene.actors,
      directedScene.shots,
      ctx.environment.colliders
    );
    expect(blockingIssues.filter((i) => i.severity === 'error').length).toBe(0);

    const pCam = new THREE.PerspectiveCamera(42, 9 / 16, 0.2, 200);
    applyCameraToThree(pCam, { ...camState, rollDeg: 4.5 });
    expect(pCam.fov).toBe(camState.fov);
    ctx.dispose();
  });
});
