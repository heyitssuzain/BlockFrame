import * as THREE from 'three';
import type { CameraShot, CharacterSpec, SceneSpec, ValidationIssue, Vec3 } from '../../core/types.js';
import { applyCameraToThree, evaluateCameraAtTime } from './cameraEngine.js';
import { validateSceneBlockingAndContinuity } from './blockingEngine.js';
import { buildSceneContext } from '../scene/sceneEngine.js';
import { resolveLightingPreset } from '../lighting/lightingEngine.js';
import type { CollisionBox } from '../world/environmentBuilder.js';

/**
 * Deterministic Previsualization, Camera Quality Evaluator & Auto-Critique Loop.
 * Works 100% locally in Node.js (zero paid vision API required) by projecting real
 * 3D Three.js character/prop bounding boxes through the actual camera matrices.
 *
 * IMPORTANT: Technical pass/fail defects are strictly separated from heuristic
 * artistic scores. Scores are diagnostic aids, NOT objective proof of excellence.
 */

export interface ProjectedBounds {
  id: string;
  minX: number; // 0 (left) .. 1 (right)
  maxX: number;
  minY: number; // 0 (top) .. 1 (bottom)
  maxY: number;
  heightFrac: number;
  widthFrac: number;
  centerX: number;
  centerY: number;
  inFront: boolean;
  fullyVisible: boolean;
  headClippedTop: boolean;
  overlapsSubtitleZone: boolean;
}

export interface ShotCategoryScores {
  composition: number;
  subjectVisibility: number;
  cameraFraming: number;
  movementSmoothness: number;
  characterBlocking: number;
  visualDepth: number;
  lighting: number;
  continuity: number;
  storyClarity: number;
  verticalReadability: number;
}

export interface ShotCritique {
  shotId: string;
  startSec: number;
  endSec: number;
  technicalPassed: boolean;
  defects: ValidationIssue[];
  /** Diagnostic heuristic scores (0–100); NOT objective proof of artistic mastery. */
  diagnosticScores: ShotCategoryScores;
  averageDiagnosticScore: number;
  subjectProjections: ProjectedBounds[];
  suggestedFix?: string;
}

export interface SceneCritiqueReport {
  sceneId: string;
  aspect: number;
  technicalPassed: boolean;
  defectCount: number;
  warningCount: number;
  averageDiagnosticScore: number;
  disclaimer: string;
  shotCritiques: ShotCritique[];
  blockingIssues: ValidationIssue[];
}

const SUBTITLE_ZONE_TOP_Y = 0.78; // Bottom 22% of 9:16 screen reserved for captions

function projectBoxToScreen(
  camera: THREE.PerspectiveCamera,
  id: string,
  min: Vec3,
  max: Vec3
): ProjectedBounds {
  const corners: THREE.Vector3[] = [];
  for (const x of [min[0], max[0]]) {
    for (const y of [min[1], max[1]]) {
      for (const z of [min[2], max[2]]) {
        corners.push(new THREE.Vector3(x, y, z));
      }
    }
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  let inFront = true;

  for (const c of corners) {
    const p = c.clone().project(camera);
    if (p.z < -1 || p.z > 1) {
      inFront = false;
    }
    const sx = (p.x + 1) * 0.5;
    const sy = (1 - p.y) * 0.5; // 0 = top, 1 = bottom
    minX = Math.min(minX, sx);
    maxX = Math.max(maxX, sx);
    minY = Math.min(minY, sy);
    maxY = Math.max(maxY, sy);
  }

  const heightFrac = Number(Math.max(0, maxY - minY).toFixed(3));
  const widthFrac = Number(Math.max(0, maxX - minX).toFixed(3));
  const fullyVisible = inFront && minX >= 0.0 && maxX <= 1.0 && minY >= 0.0 && maxY <= 1.0;
  const headClippedTop = inFront && minY < 0.02;
  const overlapsSubtitleZone = inFront && maxY > SUBTITLE_ZONE_TOP_Y && minY < 0.98 && maxX > 0.12 && minX < 0.88;

  return {
    id,
    minX: Number(minX.toFixed(3)),
    maxX: Number(maxX.toFixed(3)),
    minY: Number(minY.toFixed(3)),
    maxY: Number(maxY.toFixed(3)),
    heightFrac,
    widthFrac,
    centerX: Number(((minX + maxX) * 0.5).toFixed(3)),
    centerY: Number(((minY + maxY) * 0.5).toFixed(3)),
    inFront,
    fullyVisible,
    headClippedTop,
    overlapsSubtitleZone,
  };
}

function isPointInsideCollider(pt: Vec3, colliders: ReadonlyArray<CollisionBox>, pad = 0.15): boolean {
  for (const c of colliders) {
    if (c.id === 'floor') continue;
    if (
      pt[0] > c.min[0] + pad &&
      pt[0] < c.max[0] - pad &&
      pt[1] > c.min[1] + pad &&
      pt[1] < c.max[1] - pad &&
      pt[2] > c.min[2] + pad &&
      pt[2] < c.max[2] - pad
    ) {
      return true;
    }
  }
  return false;
}

function estimateActorBox(pos: Vec3): { min: Vec3; max: Vec3 } {
  return {
    min: [pos[0] - 0.95, pos[1], pos[2] - 0.75],
    max: [pos[0] + 0.95, pos[1] + 5.25, pos[2] + 0.75],
  };
}

function estimateMotionSpeed(shot: CameraShot): { maxSpeed: number; isLinearMove: boolean } {
  const kfs = shot.positionKeyframes;
  if (kfs.length < 2) return { maxSpeed: 0, isLinearMove: false };
  let maxSpeed = 0;
  let moved = false;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    const dist = Math.hypot(b.value[0] - a.value[0], b.value[1] - a.value[1], b.value[2] - a.value[2]);
    const dt = Math.max(0.05, b.t - a.t);
    const spd = dist / dt;
    if (dist > 0.25) moved = true;
    maxSpeed = Math.max(maxSpeed, spd);
  }
  return { maxSpeed: Number(maxSpeed.toFixed(2)), isLinearMove: moved && shot.easing === 'linear' };
}

/**
 * Evaluates every shot in a scene against deterministic technical pass/fail checks
 * and heuristic artistic diagnostics.
 */
export function evaluateSceneCinematography(
  scene: SceneSpec,
  characters: Map<string, CharacterSpec> = new Map(),
  opts?: { aspect?: number }
): SceneCritiqueReport {
  const aspect = opts?.aspect ?? 9 / 16;
  const ctx = buildSceneContext(scene, characters, { aspect, quality: 'draft' });
  const colliders = ctx.environment.colliders;
  const blockingIssues = validateSceneBlockingAndContinuity(
    scene.actors,
    scene.shots,
    colliders,
    scene.environment.floorY
  );

  const lightPreset = resolveLightingPreset(scene.lighting);
  const contrastRatio = lightPreset.keyIntensity / Math.max(0.25, lightPreset.hemiIntensity);
  const hasPracticals = (scene.lighting.practicalLights?.length ?? 0) > 0;
  const depthLayerCount = Math.min(
    3,
    (scene.actors.length > 0 ? 1 : 0) + (scene.props.length > 0 ? 1 : 0) + (colliders.length > 4 ? 1 : 0)
  );

  const shotCritiques: ShotCritique[] = [];
  let prevCamPos: Vec3 | null = null;
  let prevShotSize = '';

  for (const shot of scene.shots) {
    const midT = (shot.startSec + shot.endSec) * 0.5;
    const camState = evaluateCameraAtTime([shot], midT);
    applyCameraToThree(ctx.camera, camState);
    ctx.camera.updateMatrixWorld(true);

    const defects: ValidationIssue[] = [];
    const projections: ProjectedBounds[] = [];

    // Check camera inside collider
    if (isPointInsideCollider(camState.position, colliders)) {
      defects.push({
        severity: 'error',
        code: 'CAMERA_INSIDE_GEOMETRY',
        message: `Shot "${shot.id}" camera at [${camState.position.map((n) => n.toFixed(1)).join(', ')}] sits inside a solid collider.`,
        location: shot.id,
      });
    }

    // Project actors
    for (const actor of scene.actors) {
      const box = estimateActorBox(actor.spawn.position);
      const proj = projectBoxToScreen(ctx.camera, actor.actorId, box.min, box.max);
      projections.push(proj);
    }

    // Project interactive/hero props
    for (const prop of scene.props) {
      if (!prop.interactive && shot.revealPropId !== prop.propId) continue;
      const r = prop.type === 'hero-locker' ? 1.0 : 0.65 * prop.scale;
      const top = prop.type === 'hero-locker' ? 6.0 : 0.5 * prop.scale;
      const proj = projectBoxToScreen(
        ctx.camera,
        prop.propId,
        [prop.position[0] - r, prop.position[1], prop.position[2] - r],
        [prop.position[0] + r, prop.position[1] + top, prop.position[2] + r]
      );
      projections.push(proj);
    }

    const dominantId = shot.dominantSubjectId ?? scene.actors[0]?.actorId ?? scene.props[0]?.propId;
    const domProj = projections.find((p) => p.id === dominantId);
    const isCloseOrMCU =
      shot.shotSize === 'close-up' ||
      shot.shotSize === 'extreme-close-up' ||
      shot.shotSize === 'medium-close-up' ||
      shot.shotSize === 'reaction' ||
      shot.type === 'close-up' ||
      shot.type === 'extreme-close-up';
    const isInsert = shot.shotSize === 'insert' || shot.type === 'insert';

    let framingScore = 88;
    let visibilityScore = 88;
    let verticalScore = 86;
    let compositionScore = 82;

    if (domProj) {
      if (!domProj.inFront) {
        defects.push({
          severity: 'error',
          code: 'SUBJECT_BEHIND_CAMERA',
          message: `Shot "${shot.id}" dominant subject "${domProj.id}" is behind or outside camera depth plane.`,
          location: shot.id,
        });
        visibilityScore = 20;
        framingScore = 20;
      } else {
        if (domProj.headClippedTop && !isInsert) {
          defects.push({
            severity: 'warning',
            code: 'HEAD_CLIPPED_TOP',
            message: `Shot "${shot.id}" clips top of "${domProj.id}" (minY=${domProj.minY}).`,
            location: shot.id,
          });
          framingScore -= 24;
          verticalScore -= 20;
        }
        if (domProj.minY > 0.48 && !isInsert) {
          defects.push({
            severity: 'warning',
            code: 'EXCESSIVE_HEADROOM',
            message: `Shot "${shot.id}" has excessive headroom above "${domProj.id}" (minY=${domProj.minY}).`,
            location: shot.id,
          });
          framingScore -= 16;
          compositionScore -= 12;
        }
        if (domProj.heightFrac < 0.14 && !isInsert && shot.shotSize !== 'extreme-wide') {
          defects.push({
            severity: 'warning',
            code: 'SUBJECT_TOO_SMALL',
            message: `Shot "${shot.id}" subject "${domProj.id}" fills only ${(domProj.heightFrac * 100).toFixed(0)}% of frame height.`,
            location: shot.id,
          });
          framingScore -= 18;
          verticalScore -= 16;
        }
        if (domProj.overlapsSubtitleZone && (isInsert || isCloseOrMCU)) {
          defects.push({
            severity: 'warning',
            code: 'SUBTITLE_ZONE_OVERLAP',
            message: `Shot "${shot.id}" key subject "${domProj.id}" extends into lower 22% mobile caption zone (maxY=${domProj.maxY}).`,
            location: shot.id,
          });
          verticalScore -= 14;
        }
        // Check thirds balance vs dead-center monotony
        if (
          shot.composition &&
          (shot.composition === 'rule-of-thirds-left' || shot.composition === 'rule-of-thirds-right')
        ) {
          compositionScore += 6;
        } else if (shot.composition === 'foreground-frame' || shot.composition === 'leading-lines' || shot.composition === 'layered') {
          compositionScore += 8;
        }
      }
    }

    // Movement smoothness check
    const motion = estimateMotionSpeed(shot);
    let smoothnessScore = 88;
    if (motion.isLinearMove) {
      defects.push({
        severity: 'warning',
        code: 'ROBOTIC_LINEAR_MOTION',
        message: `Shot "${shot.id}" moves the camera using linear easing; switch to easeInOutCubic, smoothDamp, or cubicBezier.`,
        location: shot.id,
      });
      smoothnessScore -= 22;
    }
    if (motion.maxSpeed > 7.5 && shot.movement !== 'whip-pan') {
      defects.push({
        severity: 'warning',
        code: 'ABRUPT_CAMERA_MOTION',
        message: `Shot "${shot.id}" camera speed (${motion.maxSpeed} studs/s) may feel abrupt.`,
        location: shot.id,
      });
      smoothnessScore -= 20;
    }

    // Repeated identical framing check
    let continuityScore = 90;
    const sizeKey = shot.shotSize ?? shot.type;
    if (prevCamPos) {
      const camJump = Math.hypot(
        camState.position[0] - prevCamPos[0],
        camState.position[1] - prevCamPos[1],
        camState.position[2] - prevCamPos[2]
      );
      if (camJump < 0.7 && sizeKey === prevShotSize) {
        defects.push({
          severity: 'warning',
          code: 'REPEATED_IDENTICAL_FRAMING',
          message: `Shot "${shot.id}" repeats nearly identical framing and camera position as previous shot.`,
          location: shot.id,
        });
        continuityScore -= 25;
      }
    }
    prevCamPos = camState.position;
    prevShotSize = sizeKey;

    const lightingScore = Math.max(
      40,
      Math.min(96, 66 + (contrastRatio >= 1.7 ? 14 : 4) + (hasPracticals ? 10 : 0) + (lightPreset.rimIntensity >= 0.7 ? 6 : 0))
    );
    const depthScore = Math.max(40, Math.min(95, 52 + depthLayerCount * 12 + (shot.composition === 'foreground-frame' || shot.composition === 'layered' ? 8 : 0)));
    const blockingScore = Math.max(40, 92 - blockingIssues.length * 10);
    const storyClarityScore = Math.max(40, Math.min(96, 74 + (shot.directorNote ? 12 : 0) + (domProj?.inFront ? 8 : -24)));

    const scores: ShotCategoryScores = {
      composition: Math.max(0, Math.min(100, Math.round(compositionScore))),
      subjectVisibility: Math.max(0, Math.min(100, Math.round(visibilityScore))),
      cameraFraming: Math.max(0, Math.min(100, Math.round(framingScore))),
      movementSmoothness: Math.max(0, Math.min(100, Math.round(smoothnessScore))),
      characterBlocking: Math.max(0, Math.min(100, Math.round(blockingScore))),
      visualDepth: Math.max(0, Math.min(100, Math.round(depthScore))),
      lighting: Math.max(0, Math.min(100, Math.round(lightingScore))),
      continuity: Math.max(0, Math.min(100, Math.round(continuityScore))),
      storyClarity: Math.max(0, Math.min(100, Math.round(storyClarityScore))),
      verticalReadability: Math.max(0, Math.min(100, Math.round(verticalScore))),
    };

    const avg = Math.round(
      Object.values(scores).reduce((s, v) => s + v, 0) / Object.keys(scores).length
    );

    const hasError = defects.some((d) => d.severity === 'error');
    const suggestedFix =
      defects.find((d) => d.code === 'HEAD_CLIPPED_TOP')
        ? 'Pull camera back 18% and raise target Y slightly.'
        : defects.find((d) => d.code === 'CAMERA_INSIDE_GEOMETRY')
          ? 'Move camera closer toward target outside solid collider.'
          : defects.find((d) => d.code === 'ROBOTIC_LINEAR_MOTION')
            ? 'Change easing to easeInOutCubic.'
            : defects.find((d) => d.code === 'SUBJECT_TOO_SMALL')
              ? 'Reduce camera distance or tighten FOV.'
              : undefined;

    shotCritiques.push({
      shotId: shot.id,
      startSec: shot.startSec,
      endSec: shot.endSec,
      technicalPassed: !hasError,
      defects,
      diagnosticScores: scores,
      averageDiagnosticScore: avg,
      subjectProjections: projections,
      suggestedFix,
    });
  }

  ctx.dispose();

  const allDefects = [...blockingIssues, ...shotCritiques.flatMap((c) => c.defects)];
  const defectCount = allDefects.filter((d) => d.severity === 'error').length;
  const warningCount = allDefects.filter((d) => d.severity === 'warning').length;
  const avgSceneScore =
    shotCritiques.length > 0
      ? Math.round(shotCritiques.reduce((s, c) => s + c.averageDiagnosticScore, 0) / shotCritiques.length)
      : 0;

  return {
    sceneId: scene.sceneId,
    aspect,
    technicalPassed: defectCount === 0,
    defectCount,
    warningCount,
    averageDiagnosticScore: avgSceneScore,
    disclaimer:
      'Diagnostic heuristic scores measure geometric framing, visibility, easing, and lighting balance; they are NOT objective proof of artistic excellence.',
    shotCritiques,
    blockingIssues,
  };
}

/**
 * Deterministic critique -> revise -> re-evaluate loop.
 * Automatically patches detectable camera defects (clipped head, excessive headroom,
 * robotic linear easing, subject too small, collider clip) while preserving shot intent.
 */
export function critiqueAndRefineScene(
  scene: SceneSpec,
  characters: Map<string, CharacterSpec> = new Map(),
  opts?: { aspect?: number; maxIterations?: number }
): {
  refinedScene: SceneSpec;
  before: SceneCritiqueReport;
  after: SceneCritiqueReport;
  revisionsApplied: string[];
} {
  const before = evaluateSceneCinematography(scene, characters, opts);
  let current: SceneSpec = structuredClone(scene);
  const revisionsApplied: string[] = [];
  const maxIter = opts?.maxIterations ?? 2;

  for (let iter = 0; iter < maxIter; iter++) {
    const report = iter === 0 ? before : evaluateSceneCinematography(current, characters, opts);
    let changed = false;

    for (const sc of report.shotCritiques) {
      const shot = current.shots.find((s) => s.id === sc.shotId);
      if (!shot) continue;

      for (const defect of sc.defects) {
        if (defect.code === 'ROBOTIC_LINEAR_MOTION') {
          shot.easing = 'easeInOutCubic';
          revisionsApplied.push(`${shot.id}: switched linear easing to easeInOutCubic`);
          changed = true;
        } else if (defect.code === 'HEAD_CLIPPED_TOP') {
          shot.fov = Math.min(62, shot.fov + 4);
          shot.positionKeyframes = shot.positionKeyframes.map((kf, i) => {
            const tgt = shot.targetKeyframes[Math.min(i, shot.targetKeyframes.length - 1)].value;
            return {
              t: kf.t,
              value: [
                Number((tgt[0] + (kf.value[0] - tgt[0]) * 1.18).toFixed(3)),
                Number((kf.value[1] + 0.15).toFixed(3)),
                Number((tgt[2] + (kf.value[2] - tgt[2]) * 1.18).toFixed(3)),
              ],
            };
          });
          revisionsApplied.push(`${shot.id}: widened FOV & pulled back to eliminate top head clip`);
          changed = true;
        } else if (defect.code === 'EXCESSIVE_HEADROOM') {
          shot.targetKeyframes = shot.targetKeyframes.map((kf) => ({
            t: kf.t,
            value: [kf.value[0], Number((kf.value[1] + 0.45).toFixed(3)), kf.value[2]],
          }));
          revisionsApplied.push(`${shot.id}: raised target Y to tighten headroom`);
          changed = true;
        } else if (defect.code === 'SUBJECT_TOO_SMALL') {
          shot.positionKeyframes = shot.positionKeyframes.map((kf, i) => {
            const tgt = shot.targetKeyframes[Math.min(i, shot.targetKeyframes.length - 1)].value;
            return {
              t: kf.t,
              value: [
                Number((tgt[0] + (kf.value[0] - tgt[0]) * 0.72).toFixed(3)),
                kf.value[1],
                Number((tgt[2] + (kf.value[2] - tgt[2]) * 0.72).toFixed(3)),
              ],
            };
          });
          revisionsApplied.push(`${shot.id}: moved camera closer to enlarge dominant subject`);
          changed = true;
        } else if (defect.code === 'CAMERA_INSIDE_GEOMETRY') {
          shot.positionKeyframes = shot.positionKeyframes.map((kf, i) => {
            const tgt = shot.targetKeyframes[Math.min(i, shot.targetKeyframes.length - 1)].value;
            return {
              t: kf.t,
              value: [
                Number((kf.value[0] + (tgt[0] - kf.value[0]) * 0.3).toFixed(3)),
                kf.value[1],
                Number((kf.value[2] + (tgt[2] - kf.value[2]) * 0.3).toFixed(3)),
              ],
            };
          });
          revisionsApplied.push(`${shot.id}: pulled camera out of solid collider geometry`);
          changed = true;
        }
      }
    }

    if (!changed) break;
  }

  const after = evaluateSceneCinematography(current, characters, opts);
  return { refinedScene: current, before, after, revisionsApplied };
}
