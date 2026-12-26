import * as THREE from 'three';
import type { CharacterSpec, QualityTier, SceneSpec, Vec3 } from '../../core/types.js';
import { buildCharacterRig, type BuiltCharacterRig } from '../characters/characterBuilder.js';
import { createCharacterFromPreset } from '../characters/presets.js';
import { applyLightingToScene, type BuiltLightingRig } from '../lighting/lightingEngine.js';
import { buildProceduralEnvironment, type BuiltEnvironment } from '../world/environmentBuilder.js';
import { evaluateActorAtTime } from '../animation/animationEngine.js';
import { applyCameraToThree, evaluateCameraAtTime, type EvaluatedCameraState } from '../camera/cameraEngine.js';

/**
 * Pure deterministic 3D Scene Engine assembling lighting, environment,
 * R6/R15 rigs, interactive props, and cinematic camera into a Three.js Scene.
 */

export interface BuiltSceneContext {
  sceneData: SceneSpec;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  environment: BuiltEnvironment;
  lighting: BuiltLightingRig;
  actors: Map<string, BuiltCharacterRig>;
  actorDefaultFaces: Map<string, CharacterSpec['expressions']['defaultFace']>;
  dispose(): void;
}

export function buildSceneContext(
  sceneData: SceneSpec,
  characters: Map<string, CharacterSpec>,
  opts?: { aspect?: number; quality?: QualityTier }
): BuiltSceneContext {
  const aspect = opts?.aspect ?? 9 / 16;
  const quality = opts?.quality ?? 'preview';

  const scene = new THREE.Scene();
  scene.name = `Scene_${sceneData.sceneId}`;

  const camera = new THREE.PerspectiveCamera(44, aspect, 0.2, 400);
  const lighting = applyLightingToScene(scene, sceneData.lighting, quality);
  const environment = buildProceduralEnvironment(sceneData.environment, sceneData.props, sceneData.seed);
  scene.add(environment.group);

  const actors = new Map<string, BuiltCharacterRig>();
  const actorDefaultFaces = new Map<string, CharacterSpec['expressions']['defaultFace']>();

  for (const actorSpec of sceneData.actors) {
    let charDef = characters.get(actorSpec.actorId);
    if (!charDef) {
      charDef = createCharacterFromPreset(actorSpec.actorId, {
        characterId: actorSpec.actorId,
        rig: actorSpec.rig,
      });
    } else if (actorSpec.rig && actorSpec.rig !== charDef.rig) {
      // Honor explicit scene rig override truthfully with matching hierarchy
      charDef = { ...charDef, rig: actorSpec.rig };
    }
    const builtRig = buildCharacterRig(charDef);
    builtRig.root.position.set(actorSpec.spawn.position[0], actorSpec.spawn.position[1], actorSpec.spawn.position[2]);
    builtRig.root.rotation.y = THREE.MathUtils.degToRad(actorSpec.spawn.rotationY);
    scene.add(builtRig.root);
    actors.set(actorSpec.actorId, builtRig);
    actorDefaultFaces.set(actorSpec.actorId, charDef.expressions.defaultFace);
  }

  const dispose = (): void => {
    for (const rig of actors.values()) rig.dispose();
    environment.dispose();
    scene.clear();
  };

  return { sceneData, scene, camera, environment, lighting, actors, actorDefaultFaces, dispose };
}

function interpolatePropKeyframes(ctx: BuiltSceneContext, t: number): void {
  for (const propSpec of ctx.sceneData.props) {
    if (!propSpec.keyframes || propSpec.keyframes.length === 0) continue;
    const obj = ctx.environment.props.get(propSpec.propId);
    const doorPivot = ctx.environment.interactivePivots.get(propSpec.propId);
    const kfs = propSpec.keyframes;

    let a = kfs[0];
    let b = kfs[kfs.length - 1];
    let u = 0;
    if (t <= kfs[0].t) {
      b = a;
      u = 0;
    } else if (t >= kfs[kfs.length - 1].t) {
      a = b;
      u = 1;
    } else {
      for (let i = 0; i < kfs.length - 1; i++) {
        if (t >= kfs[i].t && t <= kfs[i + 1].t) {
          a = kfs[i];
          b = kfs[i + 1];
          u = (t - a.t) / Math.max(0.0001, b.t - a.t);
          break;
        }
      }
    }
    const smooth = u * u * (3 - 2 * u);
    if (obj && a.position && b.position) {
      obj.position.set(
        a.position[0] + (b.position[0] - a.position[0]) * smooth,
        a.position[1] + (b.position[1] - a.position[1]) * smooth,
        a.position[2] + (b.position[2] - a.position[2]) * smooth
      );
    }
    if (obj && a.rotationY !== undefined && b.rotationY !== undefined) {
      obj.rotation.y = THREE.MathUtils.degToRad(a.rotationY + (b.rotationY - a.rotationY) * smooth);
    }
    if (doorPivot && a.doorOpenAngle !== undefined && b.doorOpenAngle !== undefined) {
      doorPivot.rotation.y = -THREE.MathUtils.degToRad(
        a.doorOpenAngle + (b.doorOpenAngle - a.doorOpenAngle) * smooth
      );
    }
  }
}

export function evaluateSceneFrame(
  ctx: BuiltSceneContext,
  frameIndex: number,
  fps: number
): EvaluatedCameraState {
  const t = Math.max(0, Math.min(ctx.sceneData.durationSec, frameIndex / fps));
  interpolatePropKeyframes(ctx, t);

  // Build world lookup table of actors (estimated/previous position) + props for lookTargets
  const lookPositions = new Map<string, Vec3>();
  for (const propSpec of ctx.sceneData.props) {
    const obj = ctx.environment.props.get(propSpec.propId);
    if (obj) {
      const targetY = propSpec.type === 'hero-locker' ? 3.9 : obj.position.y + 0.35;
      lookPositions.set(propSpec.propId, [obj.position.x, targetY, obj.position.z]);
    }
  }
  for (const actorSpec of ctx.sceneData.actors) {
    const rig = ctx.actors.get(actorSpec.actorId);
    const p = rig
      ? ([rig.root.position.x, rig.root.position.y + 4.4, rig.root.position.z] as Vec3)
      : ([actorSpec.spawn.position[0], actorSpec.spawn.position[1] + 4.4, actorSpec.spawn.position[2]] as Vec3);
    lookPositions.set(actorSpec.actorId, p);
  }

  const actorPositions = new Map<string, Vec3>();
  const actorRotationsYDeg = new Map<string, number>();

  for (const actorSpec of ctx.sceneData.actors) {
    const rig = ctx.actors.get(actorSpec.actorId);
    if (!rig) continue;
    const defaultFace = ctx.actorDefaultFaces.get(actorSpec.actorId) ?? 'neutral';
    evaluateActorAtTime(rig, actorSpec, t, defaultFace, ctx.sceneData.seed, lookPositions);
    actorPositions.set(actorSpec.actorId, [rig.root.position.x, rig.root.position.y, rig.root.position.z]);
    actorRotationsYDeg.set(actorSpec.actorId, THREE.MathUtils.radToDeg(rig.root.rotation.y));
    lookPositions.set(actorSpec.actorId, [rig.root.position.x, rig.root.position.y + 4.4, rig.root.position.z]);
  }

  // Ensure camera target resolves fresh positions after actor movement
  const camState = evaluateCameraAtTime(ctx.sceneData.shots, t, actorPositions, actorRotationsYDeg);
  applyCameraToThree(ctx.camera, camState);
  return camState;
}
