import * as THREE from 'three';
import type {
  CameraAngle,
  CameraEasing,
  CameraMovementType,
  CameraShot,
  CameraShotSize,
  CompositionRule,
  ValidationIssue,
  ValidationResult,
  Vec3,
} from '../../core/types.js';

/**
 * Deterministic cinematography & camera controller (v2.5).
 * Translates declarative shot specs into real Three.js PerspectiveCamera (or Orthographic)
 * poses with 14 shot sizes, 11 angles, 13 composition rules, 23 movement generators,
 * cubic Bezier / smooth-damp / spring interpolation, roll/Dutch tilt, FOV racking,
 * orientation-aware actor following, and restrained seeded shake/handheld motion.
 */

export interface CameraPresetDef {
  fov: number;
  distanceStuds: number;
  targetY: number;
  cameraY: number;
  easing: CameraEasing;
  shoulderOffset?: number;
  defaultAngle?: CameraAngle;
  defaultComposition?: CompositionRule;
  rollDeg?: number;
}

export const CAMERA_PRESETS: Record<string, CameraPresetDef> = {
  // 14 canonical shot sizes
  'extreme-wide': {
    fov: 54,
    distanceStuds: 26,
    targetY: 3.4,
    cameraY: 8.5,
    easing: 'easeInOutCubic',
    defaultAngle: 'high-angle',
    defaultComposition: 'leading-lines',
  },
  'establishing-wide': {
    fov: 50,
    distanceStuds: 16.5,
    targetY: 3.1,
    cameraY: 5.0,
    easing: 'easeInOutCubic',
    defaultAngle: 'three-quarter',
    defaultComposition: 'leading-lines',
  },
  'full-body': {
    fov: 46,
    distanceStuds: 12.2,
    targetY: 2.6,
    cameraY: 3.2,
    easing: 'easeInOutCubic',
    defaultAngle: 'three-quarter',
    defaultComposition: 'balanced',
  },
  'medium-wide': {
    fov: 44,
    distanceStuds: 9.8,
    targetY: 3.0,
    cameraY: 3.6,
    easing: 'easeInOutCubic',
    defaultAngle: 'three-quarter',
    defaultComposition: 'layered',
  },
  'wide-action': {
    fov: 48,
    distanceStuds: 13.5,
    targetY: 2.8,
    cameraY: 4.2,
    easing: 'easeInOutCubic',
    defaultAngle: 'three-quarter',
    defaultComposition: 'leading-lines',
  },
  medium: {
    fov: 42,
    distanceStuds: 7.8,
    targetY: 3.4,
    cameraY: 3.9,
    easing: 'easeInOutCubic',
    defaultAngle: 'three-quarter',
    defaultComposition: 'rule-of-thirds-left',
  },
  'medium-dialogue': {
    fov: 42,
    distanceStuds: 8.4,
    targetY: 3.5,
    cameraY: 4.0,
    easing: 'easeInOutCubic',
    defaultAngle: 'eye-level',
    defaultComposition: 'balanced',
  },
  'two-shot': {
    fov: 44,
    distanceStuds: 9.2,
    targetY: 3.3,
    cameraY: 3.9,
    easing: 'easeInOutCubic',
    defaultAngle: 'eye-level',
    defaultComposition: 'balanced',
  },
  'medium-close-up': {
    fov: 38,
    distanceStuds: 5.8,
    targetY: 4.1,
    cameraY: 4.2,
    easing: 'easeInOutCubic',
    defaultAngle: 'three-quarter',
    defaultComposition: 'rule-of-thirds-right',
  },
  'close-up': {
    fov: 34,
    distanceStuds: 4.5,
    targetY: 4.45,
    cameraY: 4.45,
    easing: 'easeOutCubic',
    defaultAngle: 'three-quarter',
    defaultComposition: 'subject-isolation',
  },
  reaction: {
    fov: 35,
    distanceStuds: 4.8,
    targetY: 4.45,
    cameraY: 4.45,
    easing: 'easeOutCubic',
    defaultAngle: 'eye-level',
    defaultComposition: 'rule-of-thirds-left',
  },
  'extreme-close-up': {
    fov: 30,
    distanceStuds: 3.0,
    targetY: 4.6,
    cameraY: 4.55,
    easing: 'easeOutExpo',
    defaultAngle: 'eye-level',
    defaultComposition: 'center',
  },
  insert: {
    fov: 34,
    distanceStuds: 4.2,
    targetY: 0.4,
    cameraY: 2.0,
    easing: 'easeOutCubic',
    defaultAngle: 'high-angle',
    defaultComposition: 'center',
  },
  'over-the-shoulder': {
    fov: 40,
    distanceStuds: 6.2,
    targetY: 4.05,
    cameraY: 4.25,
    shoulderOffset: 1.5,
    easing: 'easeInOutCubic',
    defaultAngle: 'three-quarter',
    defaultComposition: 'foreground-frame',
  },
  pov: {
    fov: 52,
    distanceStuds: 0.6,
    targetY: 4.2,
    cameraY: 4.6,
    easing: 'easeInOutCubic',
    defaultAngle: 'eye-level',
    defaultComposition: 'center',
  },
  // Legacy aliases preserved for v1/v2 compatibility
  'low-angle-hero': {
    fov: 46,
    distanceStuds: 7.4,
    targetY: 3.6,
    cameraY: 1.5,
    easing: 'easeOutCubic',
    defaultAngle: 'low-angle',
    defaultComposition: 'center',
  },
  'high-angle': {
    fov: 50,
    distanceStuds: 13.0,
    targetY: 2.2,
    cameraY: 10.5,
    easing: 'easeInOutCubic',
    defaultAngle: 'high-angle',
    defaultComposition: 'layered',
  },
  orbit: {
    fov: 44,
    distanceStuds: 8.5,
    targetY: 3.6,
    cameraY: 4.2,
    easing: 'easeInOutCubic',
    defaultAngle: 'three-quarter',
    defaultComposition: 'subject-isolation',
  },
  static: {
    fov: 40,
    distanceStuds: 7.6,
    targetY: 3.6,
    cameraY: 4.0,
    easing: 'linear',
    defaultAngle: 'eye-level',
    defaultComposition: 'center',
  },
};

export interface LensMetrics {
  verticalFovDeg: number;
  horizontalFovDeg: number;
  focalLengthMmEq: number;
  aspect: number;
}

export function fovToFocalLengthMm(verticalFovDeg: number, sensorHeightMm = 24): number {
  const rad = THREE.MathUtils.degToRad(Math.max(10, Math.min(120, verticalFovDeg)));
  return Number((sensorHeightMm / (2 * Math.tan(rad / 2))).toFixed(1));
}

export function focalLengthMmToFov(focalLengthMm: number, sensorHeightMm = 24): number {
  const mm = Math.max(10, Math.min(200, focalLengthMm));
  return Number(THREE.MathUtils.radToDeg(2 * Math.atan(sensorHeightMm / (2 * mm))).toFixed(1));
}

export function computeHorizontalFovDeg(verticalFovDeg: number, aspect: number): number {
  const vRad = THREE.MathUtils.degToRad(verticalFovDeg);
  const hRad = 2 * Math.atan(Math.tan(vRad / 2) * aspect);
  return Number(THREE.MathUtils.radToDeg(hRad).toFixed(2));
}

export function computeLensMetrics(verticalFovDeg: number, aspect = 9 / 16): LensMetrics {
  return {
    verticalFovDeg,
    horizontalFovDeg: computeHorizontalFovDeg(verticalFovDeg, aspect),
    focalLengthMmEq: fovToFocalLengthMm(verticalFovDeg),
    aspect,
  };
}

/**
 * Computes camera distance required so a subject of given height fills
 * targetFillFraction (0..1) of the vertical frame cleanly (with Roblox headroom).
 */
export function computeFramingDistance(
  subjectHeightStuds: number,
  verticalFovDeg: number,
  targetFillFraction = 0.56
): number {
  const clampedFill = Math.max(0.15, Math.min(0.92, targetFillFraction));
  const halfFov = THREE.MathUtils.degToRad(Math.max(15, Math.min(100, verticalFovDeg)) / 2);
  const visibleHeight = subjectHeightStuds / clampedFill;
  return Number((visibleHeight / (2 * Math.tan(halfFov))).toFixed(2));
}

/**
 * Evaluates a cubic Bezier curve Y(x) using Newton-Raphson inversion.
 * Deterministic and exact for easing presets.
 */
export function evaluateCubicBezier(x: number, x1: number, y1: number, x2: number, y2: number): number {
  const clamped = Math.max(0, Math.min(1, x));
  if (clamped === 0 || clamped === 1) return clamped;

  const sampleX = (t: number) =>
    3 * Math.pow(1 - t, 2) * t * x1 + 3 * (1 - t) * t * t * x2 + t * t * t;
  const sampleDX = (t: number) =>
    3 * Math.pow(1 - t, 2) * x1 + 6 * (1 - t) * t * (x2 - x1) + 3 * t * t * (1 - x2);
  const sampleY = (t: number) =>
    3 * Math.pow(1 - t, 2) * t * y1 + 3 * (1 - t) * t * t * y2 + t * t * t;

  let t = clamped;
  for (let i = 0; i < 6; i++) {
    const err = sampleX(t) - clamped;
    const dx = sampleDX(t);
    if (Math.abs(err) < 1e-5 || Math.abs(dx) < 1e-6) break;
    t = Math.max(0, Math.min(1, t - err / dx));
  }
  return sampleY(t);
}

/**
 * Analytical critically/under-damped spring curve mapped cleanly to [0..1] start/end.
 */
export function evaluateSpringEase(u: number, stiffness = 12, damping = 0.78): number {
  const x = Math.max(0, Math.min(1, u));
  if (x === 0) return 0;
  if (x === 1) return 1;
  const zeta = Math.max(0.25, Math.min(1.5, damping));
  const w0 = Math.max(3, Math.min(30, stiffness));
  if (zeta < 1) {
    const wd = w0 * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * w0 * x);
    return 1 - decay * (Math.cos(wd * x) + ((zeta * w0) / wd) * Math.sin(wd * x));
  }
  const decay = Math.exp(-w0 * x);
  return 1 - decay * (1 + w0 * x);
}

export interface EasingParams {
  bezier?: [number, number, number, number];
  springStiffness?: number;
  springDamping?: number;
}

export function applyEasing(u: number, easing: CameraEasing, params?: EasingParams): number {
  const x = Math.max(0, Math.min(1, u));
  switch (easing) {
    case 'linear':
      return x;
    case 'easeInQuad':
      return x * x;
    case 'easeOutQuad':
      return 1 - (1 - x) * (1 - x);
    case 'easeInOutQuad':
      return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    case 'easeInCubic':
      return x * x * x;
    case 'easeOutCubic':
      return 1 - Math.pow(1 - x, 3);
    case 'easeInOutCubic':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'easeOutExpo':
      return x === 1 ? 1 : 1 - Math.pow(2, -10 * x);
    case 'cubicBezier': {
      const [x1, y1, x2, y2] = params?.bezier ?? [0.22, 1.0, 0.36, 1.0];
      return evaluateCubicBezier(x, x1, y1, x2, y2);
    }
    case 'smoothDamp':
      // Smootherstep (quintic Hermite) approximates zero-jerk smooth damping deterministically
      return x * x * x * (x * (x * 6 - 15) + 10);
    case 'spring':
      return evaluateSpringEase(x, params?.springStiffness ?? 10, params?.springDamping ?? 0.82);
  }
}

function interpolateKeyframes(
  keyframes: ReadonlyArray<{ t: number; value: Vec3 }>,
  t: number,
  easing: CameraEasing,
  params?: EasingParams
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
      const e = applyEasing(u, easing, params);
      return [
        a.value[0] + (b.value[0] - a.value[0]) * e,
        a.value[1] + (b.value[1] - a.value[1]) * e,
        a.value[2] + (b.value[2] - a.value[2]) * e,
      ];
    }
  }
  return [...last.value];
}

function interpolateScalarKeyframes(
  keyframes: ReadonlyArray<{ t: number; value: number }> | undefined,
  fallback: number,
  t: number,
  easing: CameraEasing,
  params?: EasingParams
): number {
  if (!keyframes || keyframes.length === 0) return fallback;
  if (keyframes.length === 1 || t <= keyframes[0].t) return keyframes[0].value;
  const last = keyframes[keyframes.length - 1];
  if (t >= last.t) return last.value;
  for (let i = 0; i < keyframes.length - 1; i++) {
    const a = keyframes[i];
    const b = keyframes[i + 1];
    if (t >= a.t && t <= b.t) {
      const u = (t - a.t) / Math.max(0.0001, b.t - a.t);
      const e = applyEasing(u, easing, params);
      return a.value + (b.value - a.value) * e;
    }
  }
  return last.value;
}

export function computeDeterministicShake(t: number, intensity: number, handheld = false): Vec3 {
  if (intensity <= 0 && !handheld) return [0, 0, 0];
  if (handheld) {
    // Low-frequency organic breathing drift instead of high-frequency jitter
    const amp = Math.min(0.14, (intensity || 0.3) * 0.08);
    return [
      (Math.sin(t * 1.9) * 0.65 + Math.sin(t * 3.7) * 0.35) * amp,
      (Math.cos(t * 2.3) * 0.7 + Math.sin(t * 4.1) * 0.3) * amp * 0.85,
      Math.sin(t * 1.4) * amp * 0.25,
    ];
  }
  const amp = Math.min(0.25, intensity * 0.14);
  return [
    (Math.sin(t * 23.1) + Math.sin(t * 37.7) * 0.5) * amp,
    (Math.cos(t * 29.3) + Math.sin(t * 41.9) * 0.4) * amp,
    Math.sin(t * 19.7) * 0.4 * amp,
  ];
}

export interface AngleOffsetConfig {
  heightDelta: number;
  azimuthDeg: number;
  rollDeg: number;
}

export function getAngleConfig(angle: CameraAngle = 'three-quarter'): AngleOffsetConfig {
  switch (angle) {
    case 'eye-level':
      return { heightDelta: 0.0, azimuthDeg: 0, rollDeg: 0 };
    case 'three-quarter':
      return { heightDelta: 0.25, azimuthDeg: 28, rollDeg: 0 };
    case 'profile':
      return { heightDelta: 0.1, azimuthDeg: 78, rollDeg: 0 };
    case 'low-angle':
      return { heightDelta: -1.9, azimuthDeg: 18, rollDeg: 0 };
    case 'high-angle':
      return { heightDelta: 3.4, azimuthDeg: 20, rollDeg: 0 };
    case 'ground-level':
      return { heightDelta: -3.2, azimuthDeg: 14, rollDeg: 0 };
    case 'birds-eye':
      return { heightDelta: 7.5, azimuthDeg: 15, rollDeg: 0 };
    case 'overhead':
      return { heightDelta: 10.2, azimuthDeg: 0, rollDeg: 0 };
    case 'dutch':
      return { heightDelta: 0.1, azimuthDeg: 22, rollDeg: 5.5 };
    case 'rear-tracking':
      return { heightDelta: 0.6, azimuthDeg: 162, rollDeg: 0 };
    case 'front-tracking':
      return { heightDelta: -0.2, azimuthDeg: 12, rollDeg: 0 };
  }
}

export function computeCompositionTargetOffset(
  composition: CompositionRule = 'center',
  distanceStuds: number,
  fovDeg: number,
  aspect = 9 / 16
): { rightOffset: number; upOffset: number } {
  const halfH = Math.tan(THREE.MathUtils.degToRad(fovDeg / 2)) * distanceStuds;
  const halfW = halfH * aspect;
  switch (composition) {
    case 'rule-of-thirds-left':
      // Shift target right so subject rests on left vertical third (~33%)
      return { rightOffset: halfW * 0.28, upOffset: halfH * 0.04 };
    case 'rule-of-thirds-right':
      return { rightOffset: -halfW * 0.28, upOffset: halfH * 0.04 };
    case 'negative-space':
      return { rightOffset: halfW * 0.36, upOffset: halfH * 0.06 };
    case 'off-center':
      return { rightOffset: halfW * 0.22, upOffset: 0 };
    case 'subject-isolation':
      return { rightOffset: 0, upOffset: halfH * 0.05 };
    default:
      return { rightOffset: 0, upOffset: 0 };
  }
}

export interface CameraMotionSpec {
  movement: CameraMovementType;
  startSec: number;
  endSec: number;
  basePos: Vec3;
  baseTarget: Vec3;
  secondaryTarget?: Vec3;
  amount?: number;
  arcDeg?: number;
  fovStart?: number;
  fovEnd?: number;
  rollDeg?: number;
}

/**
 * Generates smooth, multi-keyframe camera motion curves for all 23 supported
 * cinematic camera movements. Always deterministic and seek-safe.
 */
export function generateCameraMotionKeyframes(spec: CameraMotionSpec): {
  positionKeyframes: Array<{ t: number; value: Vec3 }>;
  targetKeyframes: Array<{ t: number; value: Vec3 }>;
  fovKeyframes?: Array<{ t: number; value: number }>;
  rollKeyframes?: Array<{ t: number; value: number }>;
} {
  const { startSec, endSec, basePos, baseTarget } = spec;
  const dx = basePos[0] - baseTarget[0];
  const dz = basePos[2] - baseTarget[2];
  const horizDist = Math.max(1.2, Math.hypot(dx, dz));
  const dirX = dx / horizDist;
  const dirZ = dz / horizDist;
  const rightX = -dirZ;
  const rightZ = dirX;
  const amount = spec.amount ?? 1.8;

  const mk = (p0: Vec3, p1: Vec3, t0: Vec3 = baseTarget, t1: Vec3 = baseTarget) => ({
    positionKeyframes: [
      { t: startSec, value: p0.map((v) => Number(v.toFixed(3))) as Vec3 },
      { t: endSec, value: p1.map((v) => Number(v.toFixed(3))) as Vec3 },
    ],
    targetKeyframes: [
      { t: startSec, value: t0.map((v) => Number(v.toFixed(3))) as Vec3 },
      { t: endSec, value: t1.map((v) => Number(v.toFixed(3))) as Vec3 },
    ],
  });

  switch (spec.movement) {
    case 'static':
      return mk(basePos, basePos);

    case 'dolly-in':
    case 'push-in-reveal': {
      const d = Math.min(horizDist - 2.0, amount);
      return {
        ...mk(basePos, [basePos[0] - dirX * d, basePos[1] - 0.12, basePos[2] - dirZ * d]),
        fovKeyframes:
          spec.fovStart && spec.fovEnd
            ? [
                { t: startSec, value: spec.fovStart },
                { t: endSec, value: spec.fovEnd },
              ]
            : undefined,
      };
    }

    case 'dolly-out':
    case 'pull-back-reveal': {
      const d = amount * 1.15;
      return {
        ...mk(basePos, [basePos[0] + dirX * d, basePos[1] + 0.35, basePos[2] + dirZ * d]),
        fovKeyframes:
          spec.fovStart && spec.fovEnd
            ? [
                { t: startSec, value: spec.fovStart },
                { t: endSec, value: spec.fovEnd },
              ]
            : undefined,
      };
    }

    case 'track-left':
      return mk(
        basePos,
        [basePos[0] - rightX * amount, basePos[1], basePos[2] - rightZ * amount],
        baseTarget,
        [baseTarget[0] - rightX * amount * 0.45, baseTarget[1], baseTarget[2] - rightZ * amount * 0.45]
      );

    case 'track-right':
      return mk(
        basePos,
        [basePos[0] + rightX * amount, basePos[1], basePos[2] + rightZ * amount],
        baseTarget,
        [baseTarget[0] + rightX * amount * 0.45, baseTarget[1], baseTarget[2] + rightZ * amount * 0.45]
      );

    case 'track-forward':
    case 'lead':
      return mk(
        basePos,
        [basePos[0] - dirX * amount, basePos[1], basePos[2] - dirZ * amount],
        baseTarget,
        [baseTarget[0] - dirX * amount, baseTarget[1], baseTarget[2] - dirZ * amount]
      );

    case 'track-backward':
    case 'follow':
      return mk(
        basePos,
        [basePos[0] + dirX * amount, basePos[1], basePos[2] + dirZ * amount],
        baseTarget,
        [baseTarget[0] + dirX * amount, baseTarget[1], baseTarget[2] + dirZ * amount]
      );

    case 'pan':
    case 'whip-pan': {
      const endTarget = spec.secondaryTarget ?? [baseTarget[0] + rightX * amount * 1.4, baseTarget[1], baseTarget[2] + rightZ * amount * 1.4];
      return {
        ...mk(basePos, basePos, baseTarget, endTarget),
        rollKeyframes:
          spec.movement === 'whip-pan'
            ? [
                { t: startSec, value: 0 },
                { t: (startSec + endSec) * 0.5, value: 3.5 },
                { t: endSec, value: 0 },
              ]
            : undefined,
      };
    }

    case 'tilt': {
      const endTarget = spec.secondaryTarget ?? [baseTarget[0], baseTarget[1] + amount * 0.9, baseTarget[2]];
      return mk(basePos, basePos, baseTarget, endTarget);
    }

    case 'rack-target': {
      const endTarget = spec.secondaryTarget ?? baseTarget;
      return {
        ...mk(basePos, [basePos[0] - dirX * 0.6, basePos[1], basePos[2] - dirZ * 0.6], baseTarget, endTarget),
      };
    }

    case 'crane-up':
      return mk(basePos, [basePos[0], basePos[1] + amount * 1.2, basePos[2]], baseTarget, [baseTarget[0], baseTarget[1] + amount * 0.45, baseTarget[2]]);

    case 'crane-down':
      return mk(basePos, [basePos[0], Math.max(1.2, basePos[1] - amount * 1.2), basePos[2]], baseTarget, [baseTarget[0], Math.max(0.8, baseTarget[1] - amount * 0.35), baseTarget[2]]);

    case 'pedestal-up':
      return mk(basePos, [basePos[0], basePos[1] + amount * 0.75, basePos[2]], baseTarget, [baseTarget[0], baseTarget[1] + amount * 0.75, baseTarget[2]]);

    case 'pedestal-down':
      return mk(basePos, [basePos[0], Math.max(0.9, basePos[1] - amount * 0.75), basePos[2]], baseTarget, [baseTarget[0], Math.max(0.6, baseTarget[1] - amount * 0.75), baseTarget[2]]);

    case 'ots-drift':
      return mk(
        basePos,
        [basePos[0] + rightX * 0.45 - dirX * 0.6, basePos[1] - 0.05, basePos[2] + rightZ * 0.45 - dirZ * 0.6],
        baseTarget,
        baseTarget
      );

    case 'handheld':
      return mk(basePos, [basePos[0] - dirX * 0.35, basePos[1] - 0.04, basePos[2] - dirZ * 0.35]);

    case 'orbit':
    case 'arc': {
      const spanRad = THREE.MathUtils.degToRad(spec.arcDeg ?? (spec.movement === 'orbit' ? 54 : 32));
      const baseAngle = Math.atan2(dx, dz);
      const samples = 5;
      const posKfs: Array<{ t: number; value: Vec3 }> = [];
      for (let i = 0; i < samples; i++) {
        const u = i / (samples - 1);
        const theta = baseAngle + (u - 0.5) * spanRad;
        posKfs.push({
          t: Number((startSec + (endSec - startSec) * u).toFixed(3)),
          value: [
            Number((baseTarget[0] + Math.sin(theta) * horizDist).toFixed(3)),
            Number((basePos[1] + Math.sin(u * Math.PI) * 0.15).toFixed(3)),
            Number((baseTarget[2] + Math.cos(theta) * horizDist).toFixed(3)),
          ],
        });
      }
      return {
        positionKeyframes: posKfs,
        targetKeyframes: [
          { t: startSec, value: baseTarget },
          { t: endSec, value: baseTarget },
        ],
      };
    }
  }
}

export interface EvaluatedCameraState {
  shotId: string;
  position: Vec3;
  target: Vec3;
  fov: number;
  rollDeg: number;
  projection: 'perspective' | 'orthographic';
  orthoSize: number;
  fadeAlpha: number;
  shotSize?: CameraShotSize;
  angle?: CameraAngle;
  composition?: CompositionRule;
  movement?: CameraMovementType;
}

export function evaluateCameraAtTime(
  shots: ReadonlyArray<CameraShot>,
  t: number,
  actorPositions?: Map<string, Vec3>,
  actorRotationsYDeg?: Map<string, number>
): EvaluatedCameraState {
  if (shots.length === 0) {
    return {
      shotId: 'default',
      position: [0, 4.5, 10],
      target: [0, 3.2, 0],
      fov: 44,
      rollDeg: 0,
      projection: 'perspective',
      orthoSize: 10,
      fadeAlpha: 0,
    };
  }

  let shot = shots[shots.length - 1];
  for (const s of shots) {
    if (t >= s.startSec && t < s.endSec) {
      shot = s;
      break;
    }
  }

  const easingParams: EasingParams = {
    bezier: shot.bezier,
    springStiffness: shot.springStiffness,
    springDamping: shot.springDamping,
  };

  let pos = interpolateKeyframes(shot.positionKeyframes, t, shot.easing, easingParams);
  let target = interpolateKeyframes(shot.targetKeyframes, t, shot.easing, easingParams);
  const fov = interpolateScalarKeyframes(shot.fovKeyframes, shot.fov, t, shot.easing, easingParams);
  const rollDeg = interpolateScalarKeyframes(
    shot.rollKeyframes,
    shot.rollDeg ?? (shot.angle === 'dutch' ? 5.0 : 0),
    t,
    shot.easing,
    easingParams
  );

  // Follow actor override (optionally rotated relative to actor heading)
  if (shot.followActorId && actorPositions?.has(shot.followActorId)) {
    const actorPos = actorPositions.get(shot.followActorId)!;
    const rawOffset = shot.followOffset ?? [0, 4.2, 8.0];
    let offset: Vec3 = rawOffset;
    if (shot.followRelativeToActor && actorRotationsYDeg?.has(shot.followActorId)) {
      const yaw = THREE.MathUtils.degToRad(actorRotationsYDeg.get(shot.followActorId)!);
      const cos = Math.cos(yaw);
      const sin = Math.sin(yaw);
      offset = [
        rawOffset[0] * cos + rawOffset[2] * sin,
        rawOffset[1],
        -rawOffset[0] * sin + rawOffset[2] * cos,
      ];
    }
    pos = [actorPos[0] + offset[0], actorPos[1] + offset[1], actorPos[2] + offset[2]];
    target = [actorPos[0], actorPos[1] + 3.4, actorPos[2]];
  }

  // Deterministic restrained shake / handheld drift
  const useHandheld = Boolean(shot.handheldMode || shot.movement === 'handheld');
  const shake = computeDeterministicShake(t, shot.shakeIntensity ?? 0, useHandheld);
  pos = [pos[0] + shake[0], pos[1] + shake[1], pos[2] + shake[2]];

  // Subtle Z-roll breathing when handheld
  const handheldRoll = useHandheld ? Math.sin(t * 1.15) * 0.6 : 0;

  // Handle transition fade-to-black only on final 0.45s when explicitly requested
  let fadeAlpha = 0;
  if (shot.transitionOut === 'fade-black') {
    const remaining = shot.endSec - t;
    if (remaining < 0.45 && remaining >= 0) {
      fadeAlpha = Math.max(0, Math.min(1, 1 - remaining / 0.45));
    }
  }

  return {
    shotId: shot.id,
    position: pos,
    target,
    fov,
    rollDeg: rollDeg + handheldRoll,
    projection: shot.projection ?? 'perspective',
    orthoSize: shot.orthoSize ?? 10,
    fadeAlpha,
    shotSize: shot.shotSize,
    angle: shot.angle,
    composition: shot.composition,
    movement: shot.movement,
  };
}

export function applyCameraToThree(
  camera: THREE.PerspectiveCamera,
  state: EvaluatedCameraState
): void {
  camera.fov = state.fov;
  camera.position.set(state.position[0], state.position[1], state.position[2]);
  camera.up.set(0, 1, 0);
  camera.lookAt(state.target[0], state.target[1], state.target[2]);
  if (Math.abs(state.rollDeg) > 0.001) {
    camera.rotateZ(THREE.MathUtils.degToRad(state.rollDeg));
  }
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
    if (shot.rollDeg && Math.abs(shot.rollDeg) > 12) {
      issues.push({
        severity: 'warning',
        code: 'EXTREME_DUTCH_ROLL',
        message: `Shot "${shot.id}" rollDeg (${shot.rollDeg}°) exceeds recommended cinematic limit (±12°).`,
      });
    }
  }

  return {
    valid: !issues.some((i) => i.severity === 'error'),
    issues,
  };
}
