import { describe, expect, it } from 'vitest';
import {
  blendPoses,
  evaluateActorAtTime,
  evaluateClipPose,
  resolveExpressionAtTime,
  validateActorAnimationTimeline,
} from '../src/engine/animation/animationEngine.js';
import {
  computeDeterministicShake,
  evaluateCameraAtTime,
  validateCameraTimeline,
} from '../src/engine/camera/cameraEngine.js';
import { buildCharacterRig } from '../src/engine/characters/characterBuilder.js';
import { createCharacterFromPreset } from '../src/engine/characters/presets.js';
import type { AnimationClipName } from '../src/core/types.js';

describe('Animation & Cinematography Engines', () => {
  it('evaluates all 15 animation clips cleanly on both R6 and R15 rigs', () => {
    const clips: AnimationClipName[] = [
      'idle', 'walk', 'run', 'jump', 'fall', 'turn', 'wave', 'point', 'sit', 'crouch', 'react', 'talk', 'surprised', 'comedy_fall', 'interact',
    ];
    const r6 = buildCharacterRig(createCharacterFromPreset('maya', { rig: 'R6' }));
    const r15 = buildCharacterRig(createCharacterFromPreset('detective', { rig: 'R15' }));

    for (const clip of clips) {
      const p1 = evaluateClipPose(clip, 0.25);
      const p2 = evaluateClipPose(clip, 0.5);
      const blended = blendPoses(p1, p2, 0.5);
      expect(Number.isFinite(blended.rootOffsetY)).toBe(true);

      evaluateActorAtTime(r6, {
        actorId: 'maya', rig: 'R6', spawn: { position: [0, 0, 0], rotationY: 0 },
        clips: [{ clip, startSec: 0, endSec: 2, speed: 1, blendIn: 0.1, blendOut: 0.1 }],
        expressions: [], lookTargets: [],
      }, 0.4);
      evaluateActorAtTime(r15, {
        actorId: 'detective', rig: 'R15', spawn: { position: [0, 0, 0], rotationY: 0 },
        clips: [{ clip, startSec: 0, endSec: 2, speed: 1, blendIn: 0.1, blendOut: 0.1 }],
        expressions: [], lookTargets: [],
      }, 0.4);
    }

    r6.dispose();
    r15.dispose();
  });

  it('produces seeded non-synced blinks and detects animation/camera overlaps', () => {
    const actor = {
      actorId: 'maya', rig: 'R6' as const, spawn: { position: [0, 0, 0] as [number, number, number], rotationY: 0 },
      clips: [
        { clip: 'walk' as const, startSec: 0, endSec: 3, speed: 1, blendIn: 0.1, blendOut: 0.1 },
        { clip: 'idle' as const, startSec: 1.5, endSec: 4, speed: 1, blendIn: 0.1, blendOut: 0.1 },
      ],
      expressions: [{ atSec: 0, face: 'neutral' as const }, { atSec: 2, face: 'surprised' as const }],
      lookTargets: [],
    };
    expect(resolveExpressionAtTime(actor, 2.1, 'neutral', 101)).toBe('surprised');
    expect(validateActorAnimationTimeline(actor, 4).issues.some((i) => i.code === 'CLIP_HEAVY_OVERLAP')).toBe(true);

    const shakeA = computeDeterministicShake(1.23, 0.2);
    const shakeB = computeDeterministicShake(1.23, 0.2);
    expect(shakeA).toEqual(shakeB);

    const badCam = validateCameraTimeline([
      { id: 'a', startSec: 0, endSec: 3, type: 'wide', fov: 44, easing: 'linear', positionKeyframes: [{ t: 0, value: [0, 3, 8] }], targetKeyframes: [{ t: 0, value: [0, 2, 0] }], shakeIntensity: 0, transitionOut: 'hard-cut' },
      { id: 'b', startSec: 2, endSec: 4, type: 'close-up', fov: 35, easing: 'linear', positionKeyframes: [{ t: 2, value: [0, 3, 4] }], targetKeyframes: [{ t: 2, value: [0, 2, 0] }], shakeIntensity: 0, transitionOut: 'hard-cut' },
    ], 4);
    expect(badCam.valid).toBe(false);
    expect(evaluateCameraAtTime([
      { id: 'a', startSec: 0, endSec: 2, type: 'close-up', fov: 35, easing: 'easeOutCubic', positionKeyframes: [{ t: 0, value: [0, 4, 8] }, { t: 2, value: [0, 4, 4] }], targetKeyframes: [{ t: 0, value: [0, 3, 0] }], shakeIntensity: 0, transitionOut: 'fade-black' },
    ], 1.9).fadeAlpha).toBeGreaterThan(0);
  });
});
