import * as THREE from 'three';
import type { CameraEasing, CameraShot, ValidationIssue, ValidationResult, Vec3 } from '../../core/types.js';

/**
 * Deterministic cinematography & camera controller.
 * Translates declarative shot specs into real Three.js PerspectiveCamera poses
 * with smooth easing, follow targets, orbit, dolly, and restrained seeded shake.
 */

export interface CameraPresetDef {
  fov: number;
  distanceStuds: number;
  targetY: number;
  cameraY: number;
  easing: CameraEasing;
  shoulderOffset?: number;
}

export const CAMERA_PRESETS: Record<string, CameraPresetDef> = {
  'establishing-wide': { fov: 50, distanceStuds: 18, targetY: 3.2, cameraY: 5.2, easing: 'easeInOutCubic' },
  'wide-action': { fov: 48, distanceStuds: 14, targetY: 2.8, cameraY: 4.5, easing: 'easeInOutCubic' },
  'medium-dialogue': { fov: 42, distanceStuds: 8.2, targetY: 3.5, cameraY: 4.1, easing: 'easeInOutCubic' },
  medium: { fov: 42, distanceStuds: 8.5, targetY: 3.4, cameraY: 4.2, easing: 'easeInOutCubic' },
  'over-the-shoulder': { fov: 40, distanceStuds: 6.0, targetY: 4.1, cameraY: 4.3, shoulderOffset: 1.4, easing: 'easeInOutCubic' },
  'close-up': { fov: 35, distanceStuds: 4.4, targetY: 4.55, cameraY: 4.5, easing: 'easeOutCubic' },
  'extreme-close-up': { fov: 32, distanceStuds: 3.0, targetY: 4.6, cameraY: 4.55, easing: 'easeOutExpo' },
  'low-angle-hero': { fov: 48, distanceStuds: 7.4, targetY: 3.8, cameraY: 1.4, easing: 'easeOutCubic' },
  'high-angle': { fov: 52, distanceStuds: 13, targetY: 2.0, cameraY: 12.0, easing: 'easeInOutCubic' },
  orbit: { fov: 44, distanceStuds: 8.5, targetY: 3.8, cameraY: 4.4, easing: 'easeInOutCubic' },
  static: { fov: 42, distanceStuds: 8.0, targetY: 3.6, cameraY: 4.2, easing: 'linear' },
};

export function applyEasing(u: number, easing: CameraEasing): number {
  const x = Math.max(0, Math.min(1, u));
  switch (easing) {
    case 'linear':
      return x;
    case 'easeInCubic':
      return x * x * x;
    case 'easeOutCubic':
      return 1 - Math.pow(1 - x, 3);
    case 'easeInOutCubic':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'easeOutExpo':
      return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
    case 'easeInOutQuad':
      return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
  }
}

function interpolateKeyframes(
  keyframes: ReadonlyArray<{ t: number; value: Vec3 }>,
  t: number,
  easing: CameraEasing
): Vec3 {
  if (keyframes.length === 1 || t <= keyframes[0].t) {
    return [...keyframes[0].value];
  }
  const last = keyframes[keyframes.length - 1];
  if (t >= last.t) {
    return [...last.value];
  }
  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (t >= a.t && t <= b.t) {
      const u = (t - a.t) / Math.max(0.0001, b.t - a.t);
      const e = applyEasing(u, easing);
      return [
        a.value[0] + (b.value[0] - a.value[0]) * e,
        a.value[1] + (b.value[1] - a.value[1]) * e,
        a.value[2] + (b.value[2] - a.value[2]) * e,
      ];
    }
  }
  return [...last.value];
}

export function computeDeterministicShake(t: number, intensity: number): Vec3 {
  if (intensity <= 0) return [0, 0, 0];
  const amp = Math.min(0.25, intensity * 0.14);
  return [
    (Math.sin(t * 23.1) + Math.sin(t * 37.7) * 0.5) * amp,
    (Math.cos(t * 29.3) + Math.sin(t * 41.9) * 0.4) * amp,
    (Math.sin(t * 19.7) * 0.4) * amp,
  ];
}

export interface EvaluatedCameraState {
  shotId: string;
  position: Vec3;
  target: Vec3;
  fov: number;
  fadeAlpha: number;
}

export function evaluateCameraAtTime(
  shots: ReadonlyArray<CameraShot>,
  t: number,
  actorPositions?: Map<string, Vec3>
): EvaluatedCameraState {
  if (shots.length === 0) {
    return { shotId: 'default', position: [0, 4.5, 10], target: [0, 3.2, 0], fov: 44, fadeAlpha: 0 };
  }

  let shot = shots[shots.length - 1];
  for (const s of shots) {
    if (t >= s.startSec && t < s.endSec) {
      shot = s;
      break;
    }
  }

  let pos = interpolateKeyframes(shot.positionKeyframes, t, shot.easing);
  let target = interpolateKeyframes(shot.targetKeyframes, t, shot.easing);

  // Follow actor override
  if (shot.followActorId && actorPositions?.has(shot.followActorId)) {
    const actorPos = actorPositions.get(shot.followActorId)!;
    const offset = shot.followOffset ?? [0, 4.2, 8.0];
    pos = [actorPos[0] + offset[0], actorPos[1] + offset[1], actorPos[2] + offset[2]];
    target = [actorPos[0], actorPos[1] + 3.4, actorPos[2]];
  }

  // Deterministic subtle shake
  const shake = computeDeterministicShake(t, shot.shakeIntensity ?? 0);
  pos = [pos[0] + shake[0], pos[1] + shake[1], pos[2] + shake[2]];

  // Handle transition fade-to-black only on final 0.4s when explicitly requested
  let fadeAlpha = 0;
  if (shot.transitionOut === 'fade-black') {
    const remaining = shot.endSec - t;
    if (remaining < 0.45 && remaining >= 0) {
      fadeAlpha = Math.max(0, Math.min(1, 1 - remaining / 0.45));
    }
  }

  return { shotId: shot.id, position: pos, target, fov: shot.fov, fadeAlpha };
}

export function applyCameraToThree(
  camera: THREE.PerspectiveCamera,
  state: EvaluatedCameraState
): void {
  camera.fov = state.fov;
  camera.position.set(state.position[0], state.position[1], state.position[2]);
  camera.lookAt(state.target[0], state.target[1], state.target[2]);
  camera.updateProjectionMatrix();
}

export function validateCameraTimeline(shots: ReadonlyArray<CameraShot>, durationSec: number): ValidationResult {
  const issues: ValidationIssue[] = [];
  if (shots.length === 0) {
    issues.push({ severity: 'error', code: 'NO_SHOTS', message: 'Scene must define at least one camera shot.' });
    return { valid: false, issues };
  }

  for (let i = 0; i < shots.length; i++) {
    const shot = shots[i];
    if (shot.startSec >= shot.endSec) {
      issues.push({
        severity: 'error',
        code: 'INVALID_SHOT_INTERVAL',
        message: `Shot "${shot.id}" has startSec (${shot.startSec}) >= endSec (${shot.endSec}).`,
      });
    }
    if (i > 0) {
      const prev = shots[i - 1];
      if (shot.startSec < prev.endSec - 0.001) {
        issues.push({
          severity: 'error',
          code: 'OVERLAPPING_SHOTS',
          message: `Shot "${shot.id}" (${shot.startSec}s) overlaps "${prev.id}" (ends ${prev.endSec}s).`,
        });
      }
      if (shot.startSec > prev.endSec + 0.05) {
        issues.push({
          severity: 'warning',
          code: 'SHOT_GAP',
          message: `Gap of ${(shot.startSec - prev.endSec).toFixed(2)}s between "${prev.id}" and "${shot.id}".`,
        });
      }
    }
    if (shot.endSec > durationSec + 0.05) {
      issues.push({
        severity: 'error',
        code: 'SHOT_PAST_END',
        message: `Shot "${shot.id}" ends at ${shot.endSec}s past scene duration ${durationSec}s.`,
      });
    }
  }

  return {
    valid: !issues.some((i) => i.severity === 'error'),
    issues,
  };
}
