import * as THREE from 'three';
import type { CameraShot, SceneActor, SceneProp, ValidationIssue, Vec3 } from '../../core/types.js';
import type { CollisionBox } from '../world/environmentBuilder.js';

/**
 * Character Blocking & Spatial Continuity Engine.
 * Plans grounded, collision-free actor positions, natural facing angles,
 * eyelines, screen-space roles, and enforces the 180-degree continuity rule.
 */

export type StagingPattern =
  | 'single'
  | 'conversation'
  | 'confrontation'
  | 'group'
  | 'reveal'
  | 'walking-conversation'
  | 'entrance'
  | 'exit';

export interface ActorBlockingPlan {
  actorId: string;
  position: Vec3;
  rotationYDeg: number;
  screenSide: 'left' | 'right' | 'center';
  blockingRole: 'hero' | 'partner' | 'foreground' | 'midground' | 'background';
  distanceToPartner?: number;
  eyelineTargetId?: string;
  eyelineTargetPos?: Vec3;
  entranceDirection?: 'left' | 'right' | 'depth-back' | 'depth-front';
  exitDirection?: 'left' | 'right' | 'depth-back' | 'depth-front';
}

export interface AxisInfo {
  axisId: string;
  anchorA: Vec3;
  anchorB: Vec3;
  /** Normal vector perpendicular to line A->B indicating the canonical camera side (+1). */
  normalSide: Vec3;
}

/**
 * Computes yaw angle in degrees so a character whose front faces local -Z
 * looks directly toward targetPos in the XZ plane.
 */
export function computeFacingYawDeg(from: Vec3, target: Vec3): number {
  const dx = target[0] - from[0];
  const dz = target[2] - from[2];
  if (Math.hypot(dx, dz) < 0.01) return 0;
  // Front of BLOCKFRAME R6/R15 rig faces -Z (see characterBuilder.ts FaceDecal at z = -0.618).
  // Rotating local (0, 0, -1) by yaw around +Y gives (-sin(yaw), 0, -cos(yaw)).
  return Number(THREE.MathUtils.radToDeg(Math.atan2(-dx, -dz)).toFixed(2));
}

export function normalizeAngleDeg(deg: number): number {
  let a = deg % 360;
  if (a > 180) a -= 360;
  if (a < -180) a += 360;
  return a;
}

/**
 * Signed angular difference (target - current) in [-180, 180].
 */
export function shortestAngleDeltaDeg(currentDeg: number, targetDeg: number): number {
  return normalizeAngleDeg(targetDeg - currentDeg);
}

/**
 * Computes which side (+1 or -1) of the 180-degree dialogue axis a camera sits on.
 */
export function computeAxisSide(cameraPos: Vec3, anchorA: Vec3, anchorB: Vec3): 1 | -1 {
  const abX = anchorB[0] - anchorA[0];
  const abZ = anchorB[2] - anchorA[2];
  const acX = cameraPos[0] - anchorA[0];
  const acZ = cameraPos[2] - anchorA[2];
  const cross = abX * acZ - abZ * acX;
  return cross >= 0 ? 1 : -1;
}

/**
 * Builds the canonical 180-degree action axis for a pair of actors or actor + hero prop.
 */
export function createActionAxis(axisId: string, anchorA: Vec3, anchorB: Vec3): AxisInfo {
  const vx = anchorB[0] - anchorA[0];
  const vz = anchorB[2] - anchorA[2];
  const len = Math.max(0.001, Math.hypot(vx, vz));
  return {
    axisId,
    anchorA,
    anchorB,
    normalSide: [vz / len, 0, -vx / len],
  };
}

/**
 * Projects a world position into camera screen X [-1 (left) .. +1 (right)] to track screen side.
 */
export function determineScreenSide(
  actorPos: Vec3,
  cameraPos: Vec3,
  cameraTarget: Vec3
): 'left' | 'right' | 'center' {
  const forwardX = cameraTarget[0] - cameraPos[0];
  const forwardZ = cameraTarget[2] - cameraPos[2];
  const fLen = Math.max(0.001, Math.hypot(forwardX, forwardZ));
  const fx = forwardX / fLen;
  const fz = forwardZ / fLen;
  // Camera right vector = forward x up(0,1,0) = (-fz, fx)
  const rx = -fz;
  const rz = fx;
  const relX = actorPos[0] - cameraPos[0];
  const relZ = actorPos[2] - cameraPos[2];
  const sideProj = relX * rx + relZ * rz;
  if (Math.abs(sideProj) < 0.35) return 'center';
  return sideProj > 0 ? 'right' : 'left';
}

/**
 * Generates clean, collision-aware blocking plans for common Roblox storytelling patterns.
 */
export function planSceneBlocking(
  actors: ReadonlyArray<SceneActor>,
  pattern: StagingPattern,
  opts?: { center?: Vec3; floorY?: number; focusProp?: SceneProp; spacing?: number }
): ActorBlockingPlan[] {
  const center = opts?.center ?? [0, opts?.floorY ?? 0, -2.5];
  const floorY = opts?.floorY ?? 0;
  const spacing = opts?.spacing ?? (pattern === 'confrontation' ? 2.4 : 3.2);
  const plans: ActorBlockingPlan[] = [];

  if (actors.length === 0) return plans;

  if (actors.length === 1 || pattern === 'single') {
    const a = actors[0];
    const target = opts?.focusProp?.position ?? [center[0], floorY, center[2] + 6];
    plans.push({
      actorId: a.actorId,
      position: [center[0], floorY, center[2]],
      rotationYDeg: computeFacingYawDeg([center[0], floorY, center[2]], target),
      screenSide: 'center',
      blockingRole: 'hero',
      eyelineTargetId: opts?.focusProp?.propId,
      eyelineTargetPos: opts?.focusProp?.position,
    });
    return plans;
  }

  if (pattern === 'conversation' || pattern === 'confrontation' || pattern === 'walking-conversation') {
    const leftPos: Vec3 = [center[0] - spacing / 2, floorY, center[2]];
    const rightPos: Vec3 = [center[0] + spacing / 2, floorY, center[2] + (pattern === 'conversation' ? 0.35 : 0)];
    // Slightly cheat bodies ~22 deg toward camera so faces read crisply in 9:16
    const camHint: Vec3 = [center[0], floorY, center[2] + 9];
    const cheat = (from: Vec3, partner: Vec3): number => {
      const toPartner = computeFacingYawDeg(from, partner);
      const toCam = computeFacingYawDeg(from, camHint);
      return Number((toPartner + shortestAngleDeltaDeg(toPartner, toCam) * 0.38).toFixed(2));
    };
    plans.push({
      actorId: actors[0].actorId,
      position: leftPos,
      rotationYDeg: cheat(leftPos, rightPos),
      screenSide: 'left',
      blockingRole: 'hero',
      distanceToPartner: Number(Math.hypot(rightPos[0] - leftPos[0], rightPos[2] - leftPos[2]).toFixed(2)),
      eyelineTargetId: actors[1].actorId,
      eyelineTargetPos: rightPos,
    });
    plans.push({
      actorId: actors[1].actorId,
      position: rightPos,
      rotationYDeg: cheat(rightPos, leftPos),
      screenSide: 'right',
      blockingRole: 'partner',
      distanceToPartner: Number(Math.hypot(rightPos[0] - leftPos[0], rightPos[2] - leftPos[2]).toFixed(2)),
      eyelineTargetId: actors[0].actorId,
      eyelineTargetPos: leftPos,
    });
    for (let i = 2; i < actors.length; i++) {
      const px = center[0] + (i % 2 === 0 ? -1 : 1) * (spacing * 0.85);
      const pz = center[2] - 2.2 - (i - 2) * 1.1;
      const pos: Vec3 = [px, floorY, pz];
      plans.push({
        actorId: actors[i].actorId,
        position: pos,
        rotationYDeg: computeFacingYawDeg(pos, center),
        screenSide: px < center[0] ? 'left' : 'right',
        blockingRole: 'background',
        eyelineTargetId: actors[0].actorId,
        eyelineTargetPos: leftPos,
      });
    }
    return plans;
  }

  // Reveal / group / entrance / exit: staggered crescent around focal prop or center
  const focal = opts?.focusProp?.position ?? center;
  actors.forEach((a, i) => {
    const spread = (i - (actors.length - 1) / 2) * spacing;
    const zBack = i === 0 ? 1.4 : 2.1 + (i % 2) * 0.8;
    const pos: Vec3 = [focal[0] + spread * 0.65, floorY, focal[2] + zBack];
    plans.push({
      actorId: a.actorId,
      position: pos,
      rotationYDeg: computeFacingYawDeg(pos, focal),
      screenSide: spread < -0.3 ? 'left' : spread > 0.3 ? 'right' : 'center',
      blockingRole: i === 0 ? 'hero' : i === 1 ? 'partner' : 'midground',
      eyelineTargetId: opts?.focusProp?.propId ?? (i === 0 ? actors[1]?.actorId : actors[0]?.actorId),
      eyelineTargetPos: focal,
      entranceDirection: i % 2 === 0 ? 'left' : 'right',
    });
  });

  return plans;
}

/**
 * Validates spatial blocking & 180-degree continuity across a scene's actors, props, and shots.
 */
export function validateSceneBlockingAndContinuity(
  actors: ReadonlyArray<SceneActor>,
  shots: ReadonlyArray<CameraShot>,
  colliders: ReadonlyArray<CollisionBox>,
  floorY = 0
): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  // 1. Grounding & actor-to-actor overlap
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    if (Math.abs(a.spawn.position[1] - floorY) > 0.18) {
      issues.push({
        severity: 'error',
        code: 'ACTOR_FLOATING',
        message: `Actor "${a.actorId}" spawn Y (${a.spawn.position[1]}) does not rest on floorY (${floorY}).`,
      });
    }

    for (let j = i + 1; j < actors.length; j++) {
      const b = actors[j];
      const dist = Math.hypot(
        a.spawn.position[0] - b.spawn.position[0],
        a.spawn.position[2] - b.spawn.position[2]
      );
      if (dist < 1.35) {
        issues.push({
          severity: 'warning',
          code: 'ACTOR_OVERLAP',
          message: `Actors "${a.actorId}" and "${b.actorId}" spawn only ${dist.toFixed(2)} studs apart (risk of arm/body clipping).`,
        });
      }
    }

    // 2. Check actor penetrating static non-floor colliders
    for (const c of colliders) {
      if (c.id === 'floor' || c.id.startsWith('wall_')) continue;
      const [ax, ay, az] = a.spawn.position;
      const insideXZ = ax > c.min[0] + 0.15 && ax < c.max[0] - 0.15 && az > c.min[2] + 0.15 && az < c.max[2] - 0.15;
      const insideY = ay + 1.0 > c.min[1] && ay < c.max[1];
      if (insideXZ && insideY) {
        issues.push({
          severity: 'warning',
          code: 'ACTOR_PROP_INTERSECTION',
          message: `Actor "${a.actorId}" spawn overlaps prop collider "${c.id}".`,
        });
      }
    }
  }

  // 3. Facing check for two-actor dialogue/confrontation
  if (actors.length === 2) {
    const [a, b] = actors;
    const desiredAB = computeFacingYawDeg(a.spawn.position, b.spawn.position);
    const deltaA = Math.abs(shortestAngleDeltaDeg(a.spawn.rotationY, desiredAB));
    const desiredBA = computeFacingYawDeg(b.spawn.position, a.spawn.position);
    const deltaB = Math.abs(shortestAngleDeltaDeg(b.spawn.rotationY, desiredBA));
    if (deltaA > 125 && deltaB > 125) {
      issues.push({
        severity: 'warning',
        code: 'ACTORS_FACING_AWAY',
        message: `Actors "${a.actorId}" and "${b.actorId}" appear to face away from each other (deltas ${deltaA.toFixed(0)}° / ${deltaB.toFixed(0)}°).`,
      });
    }

    // 4. 180-degree axis check across consecutive shots sharing axisId or dialogue framing
    let prevAxisSide: 1 | -1 | null = null;
    let prevShotId = '';
    for (const shot of shots) {
      const cam = shot.positionKeyframes[0].value;
      const side = computeAxisSide(cam, a.spawn.position, b.spawn.position);
      const isDialogue =
        shot.shotSize === 'over-the-shoulder' ||
        shot.shotSize === 'two-shot' ||
        shot.shotSize === 'medium-dialogue' ||
        shot.type === 'over-the-shoulder' ||
        shot.type === 'medium-dialogue';
      if (isDialogue && prevAxisSide !== null && side !== prevAxisSide) {
        issues.push({
          severity: 'warning',
          code: 'AXIS_180_CROSSING',
          message: `Shot "${shot.id}" may cross the 180-degree line established by "${prevShotId}" between "${a.actorId}" and "${b.actorId}".`,
        });
      }
      if (isDialogue) {
        prevAxisSide = side;
        prevShotId = shot.id;
      }
    }
  }

  return issues;
}
