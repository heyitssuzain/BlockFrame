import * as THREE from 'three';
import { hashSeed } from '../../core/prng.js';
import type {
  AnimationClipName,
  FaceExpression,
  SceneActor,
  ValidationIssue,
  ValidationResult,
  Vec3,
} from '../../core/types.js';
import type { BuiltCharacterRig } from '../characters/characterBuilder.js';
import { clampDeg, R15_JOINT_LIMITS } from '../characters/rigDefs.js';
import { computeFacingYawDeg, shortestAngleDeltaDeg } from '../camera/blockingEngine.js';

/**
 * Pure deterministic animation engine supporting 15 clips on BOTH R6 and R15 rigs,
 * quaternion slerp clip blending, procedural breathing & seeded blinking,
 * facial expression cues, and timeline conflict validation.
 */

export interface PoseEuler {
  x: number;
  y: number;
  z: number;
}

export interface CharacterPose {
  rootOffsetY: number;
  torso: PoseEuler;
  head: PoseEuler;
  leftArm: PoseEuler;
  rightArm: PoseEuler;
  leftElbow: number;
  rightElbow: number;
  leftLeg: PoseEuler;
  rightLeg: PoseEuler;
  leftKnee: number;
  rightKnee: number;
}

const ZERO_EULER: PoseEuler = { x: 0, y: 0, z: 0 };

export function neutralPose(): CharacterPose {
  return {
    rootOffsetY: 0,
    torso: { ...ZERO_EULER },
    head: { ...ZERO_EULER },
    leftArm: { ...ZERO_EULER },
    rightArm: { ...ZERO_EULER },
    leftElbow: 0,
    rightElbow: 0,
    leftLeg: { ...ZERO_EULER },
    rightLeg: { ...ZERO_EULER },
    leftKnee: 0,
    rightKnee: 0,
  };
}

export const CLIP_CYCLE_SEC: Record<AnimationClipName, number> = {
  idle: 3.2,
  walk: 0.85,
  run: 0.52,
  jump: 0.75,
  fall: 0.8,
  turn: 0.9,
  wave: 0.55,
  point: 1.5,
  sit: 2.0,
  crouch: 1.6,
  react: 0.55,
  talk: 0.65,
  surprised: 0.55,
  comedy_fall: 0.9,
  interact: 1.1,
};

export function evaluateClipPose(clip: AnimationClipName, localT: number, speed = 1): CharacterPose {
  const pose = neutralPose();
  const cycle = CLIP_CYCLE_SEC[clip] || 1.0;
  const phase = ((localT * speed) / cycle) * Math.PI * 2;
  const u = Math.min(1, Math.max(0, (localT * speed) / cycle));

  switch (clip) {
    case 'idle':
      pose.rootOffsetY = Math.sin(phase) * 0.03;
      pose.head.y = Math.sin(phase * 0.5) * 4;
      pose.leftArm.z = -3 - Math.sin(phase) * 2;
      pose.rightArm.z = 3 + Math.sin(phase) * 2;
      pose.leftElbow = -8;
      pose.rightElbow = -8;
      break;

    case 'walk': {
      const swing = Math.sin(phase) * 32;
      pose.rootOffsetY = Math.abs(Math.sin(phase)) * 0.1;
      pose.torso.x = 3;
      pose.torso.y = Math.sin(phase) * 4;
      pose.leftArm.x = swing;
      pose.rightArm.x = -swing;
      pose.leftElbow = -16 - Math.max(0, swing * 0.35);
      pose.rightElbow = -16 - Math.max(0, -swing * 0.35);
      pose.leftLeg.x = -swing;
      pose.rightLeg.x = swing;
      pose.leftKnee = Math.max(0, -Math.cos(phase) * 28);
      pose.rightKnee = Math.max(0, Math.cos(phase) * 28);
      break;
    }

    case 'run': {
      const swing = Math.sin(phase) * 56;
      pose.rootOffsetY = Math.abs(Math.sin(phase)) * 0.24;
      pose.torso.x = 12;
      pose.torso.y = Math.sin(phase) * 8;
      pose.leftArm.x = swing;
      pose.rightArm.x = -swing;
      pose.leftElbow = -55;
      pose.rightElbow = -55;
      pose.leftLeg.x = -swing;
      pose.rightLeg.x = swing;
      pose.leftKnee = Math.max(0, -Math.cos(phase) * 58);
      pose.rightKnee = Math.max(0, Math.cos(phase) * 58);
      break;
    }

    case 'jump': {
      const arc = Math.sin(u * Math.PI);
      pose.rootOffsetY = arc * 2.1;
      pose.torso.x = u < 0.2 ? 12 : -6;
      pose.leftArm.x = -35 * arc;
      pose.rightArm.x = -35 * arc;
      pose.leftLeg.x = 22 * arc;
      pose.rightLeg.x = -18 * arc;
      pose.leftKnee = 36 * arc;
      pose.rightKnee = 28 * arc;
      break;
    }

    case 'fall':
      pose.rootOffsetY = Math.sin(phase) * 0.12;
      pose.torso.x = -14;
      pose.leftArm.x = -115 + Math.sin(phase * 2) * 16;
      pose.rightArm.x = -115 - Math.sin(phase * 2) * 16;
      pose.leftLeg.x = 18 + Math.sin(phase * 2) * 12;
      pose.rightLeg.x = -18 - Math.sin(phase * 2) * 12;
      break;

    case 'turn':
      pose.torso.y = Math.sin(u * Math.PI) * 38;
      pose.head.y = Math.sin(u * Math.PI) * 28;
      pose.leftArm.x = Math.sin(u * Math.PI) * 14;
      pose.rightArm.x = -Math.sin(u * Math.PI) * 14;
      break;

    case 'wave':
      pose.torso.y = 8;
      pose.rightArm.x = -145;
      pose.rightArm.z = 24 + Math.sin(phase) * 22;
      pose.rightElbow = -28;
      pose.leftArm.z = -5;
      pose.head.y = -6;
      break;

    case 'point':
      pose.torso.y = -12;
      pose.head.y = 8;
      pose.rightArm.x = -86;
      pose.rightArm.y = -6;
      pose.rightElbow = -6;
      pose.leftArm.z = -6;
      break;

    case 'sit':
      pose.rootOffsetY = -1.25;
      pose.leftLeg.x = -88;
      pose.rightLeg.x = -88;
      pose.leftKnee = 88;
      pose.rightKnee = 88;
      pose.leftArm.x = -18;
      pose.rightArm.x = -18;
      pose.leftElbow = -35;
      pose.rightElbow = -35;
      break;

    case 'crouch':
      pose.rootOffsetY = -0.82;
      pose.torso.x = 16;
      pose.head.x = -12;
      pose.leftLeg.x = -46;
      pose.rightLeg.x = -46;
      pose.leftKnee = 68;
      pose.rightKnee = 68;
      pose.leftArm.x = -24;
      pose.rightArm.x = -24;
      break;

    case 'react':
    case 'surprised': {
      const recoil = Math.sin(Math.min(1, u * 1.4) * Math.PI);
      pose.rootOffsetY = recoil * 0.25;
      pose.torso.x = -14 * recoil;
      pose.head.x = -8 * recoil;
      pose.leftArm.x = -55 * recoil;
      pose.rightArm.x = -55 * recoil;
      pose.leftArm.z = -24 * recoil;
      pose.rightArm.z = 24 * recoil;
      pose.leftElbow = -32 * recoil;
      pose.rightElbow = -32 * recoil;
      break;
    }

    case 'talk':
      pose.rootOffsetY = Math.sin(phase) * 0.025;
      pose.head.x = Math.sin(phase * 1.5) * 5;
      pose.head.y = Math.cos(phase) * 6;
      pose.rightArm.x = -38 + Math.sin(phase) * 14;
      pose.rightElbow = -50 + Math.sin(phase * 1.5) * 12;
      pose.leftArm.x = -18 + Math.cos(phase) * 10;
      pose.leftElbow = -30;
      break;

    case 'comedy_fall': {
      const tip = Math.min(1, u * 1.3);
      pose.rootOffsetY = tip < 0.25 ? tip * 1.6 : Math.max(-1.6, 0.4 - (tip - 0.25) * 2.6);
      pose.torso.x = -86 * tip * tip;
      pose.leftArm.x = -125 * tip;
      pose.rightArm.x = -110 * tip;
      pose.leftLeg.x = 35 * tip;
      pose.rightLeg.x = -25 * tip;
      break;
    }

    case 'interact': {
      const reach = Math.sin(u * Math.PI);
      pose.torso.x = 12 * reach;
      pose.rightArm.x = -78 * reach;
      pose.rightElbow = -22 * reach;
      pose.head.x = 8 * reach;
      break;
    }
  }

  return pose;
}

function slerpEulerDeg(a: PoseEuler, b: PoseEuler, w: number): PoseEuler {
  const qa = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(THREE.MathUtils.degToRad(a.x), THREE.MathUtils.degToRad(a.y), THREE.MathUtils.degToRad(a.z))
  );
  const qb = new THREE.Quaternion().setFromEuler(
    new THREE.Euler(THREE.MathUtils.degToRad(b.x), THREE.MathUtils.degToRad(b.y), THREE.MathUtils.degToRad(b.z))
  );
  qa.slerp(qb, w);
  const out = new THREE.Euler().setFromQuaternion(qa);
  return {
    x: THREE.MathUtils.radToDeg(out.x),
    y: THREE.MathUtils.radToDeg(out.y),
    z: THREE.MathUtils.radToDeg(out.z),
  };
}

export function blendPoses(a: CharacterPose, b: CharacterPose, weight: number): CharacterPose {
  const w = Math.max(0, Math.min(1, weight));
  const smooth = w * w * (3 - 2 * w);
  return {
    rootOffsetY: a.rootOffsetY + (b.rootOffsetY - a.rootOffsetY) * smooth,
    torso: slerpEulerDeg(a.torso, b.torso, smooth),
    head: slerpEulerDeg(a.head, b.head, smooth),
    leftArm: slerpEulerDeg(a.leftArm, b.leftArm, smooth),
    rightArm: slerpEulerDeg(a.rightArm, b.rightArm, smooth),
    leftElbow: a.leftElbow + (b.leftElbow - a.leftElbow) * smooth,
    rightElbow: a.rightElbow + (b.rightElbow - a.rightElbow) * smooth,
    leftLeg: slerpEulerDeg(a.leftLeg, b.leftLeg, smooth),
    rightLeg: slerpEulerDeg(a.rightLeg, b.rightLeg, smooth),
    leftKnee: a.leftKnee + (b.leftKnee - a.leftKnee) * smooth,
    rightKnee: a.rightKnee + (b.rightKnee - a.rightKnee) * smooth,
  };
}

function setRotDeg(obj: THREE.Object3D | undefined, e: PoseEuler): void {
  if (!obj) return;
  obj.rotation.set(
    THREE.MathUtils.degToRad(e.x),
    THREE.MathUtils.degToRad(e.y),
    THREE.MathUtils.degToRad(e.z)
  );
}

export function applyPoseToRig(rig: BuiltCharacterRig, pose: CharacterPose): void {
  const hrp = rig.pivots.HumanoidRootPart;
  if (hrp) {
    hrp.position.y = pose.rootOffsetY;
  }

  if (rig.rigType === 'R6') {
    setRotDeg(rig.pivots.Torso, pose.torso);
    setRotDeg(rig.pivots.Head, pose.head);
    setRotDeg(rig.pivots.LeftArm, pose.leftArm);
    setRotDeg(rig.pivots.RightArm, pose.rightArm);
    setRotDeg(rig.pivots.LeftLeg, pose.leftLeg);
    setRotDeg(rig.pivots.RightLeg, pose.rightLeg);
  } else {
    // R15 articulated adapter honoring safety joint limits
    const waistLimit = R15_JOINT_LIMITS.waist;
    const neckLimit = R15_JOINT_LIMITS.neck;
    setRotDeg(rig.pivots.UpperTorso, {
      x: clampDeg(pose.torso.x, waistLimit.x[0], waistLimit.x[1]),
      y: clampDeg(pose.torso.y, waistLimit.y[0], waistLimit.y[1]),
      z: clampDeg(pose.torso.z, waistLimit.z[0], waistLimit.z[1]),
    });
    setRotDeg(rig.pivots.Head, {
      x: clampDeg(pose.head.x, neckLimit.x[0], neckLimit.x[1]),
      y: clampDeg(pose.head.y, neckLimit.y[0], neckLimit.y[1]),
      z: clampDeg(pose.head.z, neckLimit.z[0], neckLimit.z[1]),
    });
    setRotDeg(rig.pivots.LeftUpperArm, {
      x: clampDeg(pose.leftArm.x * 0.72, -170, 60),
      y: clampDeg(pose.leftArm.y, -40, 40),
      z: clampDeg(pose.leftArm.z, -140, 15),
    });
    setRotDeg(rig.pivots.LeftLowerArm, {
      x: clampDeg(pose.leftElbow, -135, 0),
      y: 0,
      z: 0,
    });
    setRotDeg(rig.pivots.RightUpperArm, {
      x: clampDeg(pose.rightArm.x * 0.72, -170, 60),
      y: clampDeg(pose.rightArm.y, -40, 40),
      z: clampDeg(pose.rightArm.z, -15, 140),
    });
    setRotDeg(rig.pivots.RightLowerArm, {
      x: clampDeg(pose.rightElbow, -135, 0),
      y: 0,
      z: 0,
    });
    setRotDeg(rig.pivots.LeftUpperLeg, {
      x: clampDeg(pose.leftLeg.x, -110, 45),
      y: clampDeg(pose.leftLeg.y, -25, 25),
      z: clampDeg(pose.leftLeg.z, -35, 35),
    });
    setRotDeg(rig.pivots.LeftLowerLeg, {
      x: clampDeg(pose.leftKnee, 0, 135),
      y: 0,
      z: 0,
    });
    setRotDeg(rig.pivots.RightUpperLeg, {
      x: clampDeg(pose.rightLeg.x, -110, 45),
      y: clampDeg(pose.rightLeg.y, -25, 25),
      z: clampDeg(pose.rightLeg.z, -35, 35),
    });
    setRotDeg(rig.pivots.RightLowerLeg, {
      x: clampDeg(pose.rightKnee, 0, 135),
      y: 0,
      z: 0,
    });
  }
}

export function resolveExpressionAtTime(
  actor: SceneActor,
  t: number,
  defaultFace: FaceExpression = 'neutral',
  seed = 101
): FaceExpression {
  let active = defaultFace;
  for (const cue of actor.expressions ?? []) {
    if (cue.atSec <= t) active = cue.face;
  }
  // Deterministic blink cycle (seeded per actor so two characters never blink in sync)
  const actorSeed = hashSeed(`${seed}:${actor.actorId}`);
  const interval = 3.1 + (actorSeed % 17) * 0.1;
  const offset = ((actorSeed >>> 4) % 30) * 0.1;
  const cyclePos = (t + offset) % interval;
  if (cyclePos >= interval - 0.12 && active !== 'shocked' && active !== 'surprised') {
    return 'blink';
  }
  return active;
}

export function evaluateActorAtTime(
  rig: BuiltCharacterRig,
  actor: SceneActor,
  t: number,
  defaultFace: FaceExpression = 'neutral',
  seed = 101,
  lookPositions?: Map<string, Vec3>
): CharacterPose {
  // Position interpolation if any clip provides targetPosition
  let pos: Vec3 = [...actor.spawn.position];
  let rotY = actor.spawn.rotationY;
  let movingHeading: number | null = null;
  let moveBlend = 0;

  for (const clipTrack of actor.clips ?? []) {
    if (!clipTrack.targetPosition) continue;
    if (t >= clipTrack.endSec) {
      if (actor.moveAlongDirection !== false && (clipTrack.clip === 'walk' || clipTrack.clip === 'run')) {
        const dist = Math.hypot(clipTrack.targetPosition[0] - pos[0], clipTrack.targetPosition[2] - pos[2]);
        if (dist > 0.25) {
          movingHeading = computeFacingYawDeg(pos, clipTrack.targetPosition);
          moveBlend = 0.6;
        }
      }
      pos = [...clipTrack.targetPosition];
    } else if (t > clipTrack.startSec) {
      const u = (t - clipTrack.startSec) / Math.max(0.001, clipTrack.endSec - clipTrack.startSec);
      // Gentle ease-in-out on locomotion paths
      const smoothU = u * u * (3 - 2 * u);
      if (actor.moveAlongDirection !== false && (clipTrack.clip === 'walk' || clipTrack.clip === 'run')) {
        const dist = Math.hypot(clipTrack.targetPosition[0] - pos[0], clipTrack.targetPosition[2] - pos[2]);
        if (dist > 0.25) {
          movingHeading = computeFacingYawDeg(pos, clipTrack.targetPosition);
          moveBlend = Math.min(1, u * 4.0) * (1 - Math.max(0, (u - 0.85) / 0.15) * 0.4);
        }
      }
      pos = [
        pos[0] + (clipTrack.targetPosition[0] - pos[0]) * smoothU,
        pos[1] + (clipTrack.targetPosition[1] - pos[1]) * smoothU,
        pos[2] + (clipTrack.targetPosition[2] - pos[2]) * smoothU,
      ];
    }
  }

  // Smoothly turn body toward active walk/run direction when requested
  if (movingHeading !== null && actor.moveAlongDirection) {
    rotY = actor.spawn.rotationY + shortestAngleDeltaDeg(actor.spawn.rotationY, movingHeading) * moveBlend;
  }

  rig.root.position.set(pos[0], pos[1], pos[2]);
  rig.root.rotation.y = THREE.MathUtils.degToRad(rotY);

  // Blend active clips deterministically
  let pose = evaluateClipPose('idle', t, 1);
  const tracks = actor.clips ?? [];
  for (let i = 0; i < tracks.length; i++) {
    const tr = tracks[i];
    if (t >= tr.startSec && t <= tr.endSec) {
      const localT = t - tr.startSec;
      const trackPose = evaluateClipPose(tr.clip, localT, tr.speed ?? 1);
      const blendIn = tr.blendIn ?? 0.15;
      const w = blendIn > 0 ? Math.min(1, localT / blendIn) : 1;
      pose = blendPoses(pose, trackPose, w);
    }
  }

  // Honor actor.lookTargets for natural eyeline & head tracking toward partners/props
  if (lookPositions && actor.lookTargets && actor.lookTargets.length > 0) {
    for (const lt of actor.lookTargets) {
      if (t >= lt.startSec && t <= lt.endSec) {
        const targetPos = lookPositions.get(lt.targetId);
        if (targetPos) {
          const desiredYaw = computeFacingYawDeg(pos, targetPos);
          const relYaw = shortestAngleDeltaDeg(rotY, desiredYaw);
          const dy = targetPos[1] - (pos[1] + 4.4);
          const distXZ = Math.max(0.5, Math.hypot(targetPos[0] - pos[0], targetPos[2] - pos[2]));
          const pitchDeg = THREE.MathUtils.radToDeg(Math.atan2(dy, distXZ));
          const inBlend = Math.min(1, (t - lt.startSec) / 0.25);
          const outBlend = Math.min(1, (lt.endSec - t) / 0.25);
          const w = Math.max(0, Math.min(inBlend, outBlend));
          pose.head.y += clampDeg(relYaw, -58, 58) * w * 0.85;
          pose.head.x += clampDeg(pitchDeg, -14, 22) * w * 0.55;
          pose.torso.y += clampDeg(relYaw, -24, 24) * w * 0.25;
        }
        break;
      }
    }
  }

  applyPoseToRig(rig, pose);
  const face = resolveExpressionAtTime(actor, t, defaultFace, seed);
  rig.setExpression(face);
  return pose;
}

export function validateActorAnimationTimeline(actor: SceneActor, sceneDurationSec: number): ValidationResult {
  const issues: ValidationIssue[] = [];
  const tracks = actor.clips ?? [];

  for (let i = 0; i < tracks.length; i++) {
    const tr = tracks[i];
    if (tr.startSec >= tr.endSec) {
      issues.push({
        severity: 'error',
        code: 'INVALID_CLIP_RANGE',
        message: `Actor "${actor.actorId}" clip "${tr.clip}" has startSec (${tr.startSec}) >= endSec (${tr.endSec}).`,
      });
    }
    if (tr.endSec > sceneDurationSec + 0.05) {
      issues.push({
        severity: 'warning',
        code: 'CLIP_PAST_SCENE_END',
        message: `Actor "${actor.actorId}" clip "${tr.clip}" ends at ${tr.endSec}s past scene duration ${sceneDurationSec}s.`,
      });
    }
    if (i > 0 && tr.startSec < tracks[i - 1].endSec - 0.5) {
      issues.push({
        severity: 'warning',
        code: 'CLIP_HEAVY_OVERLAP',
        message: `Actor "${actor.actorId}" clip "${tr.clip}" overlaps "${tracks[i - 1].clip}" by ${(tracks[i - 1].endSec - tr.startSec).toFixed(2)}s.`,
      });
    }
  }

  for (const expr of actor.expressions ?? []) {
    if (expr.atSec > sceneDurationSec + 0.05) {
      issues.push({
        severity: 'warning',
        code: 'EXPRESSION_PAST_SCENE_END',
        message: `Actor "${actor.actorId}" expression "${expr.face}" triggers at ${expr.atSec}s past scene end.`,
      });
    }
  }

  return {
    valid: !issues.some((i) => i.severity === 'error'),
    issues,
  };
}
