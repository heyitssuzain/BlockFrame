import * as THREE from 'three';
import type { CharacterSpec, FaceExpression, RigType, ValidationIssue, ValidationResult } from '../../core/types.js';
import { getPartsForRig } from './rigDefs.js';
import { drawFaceToCanvas } from './faces.js';

/**
 * Procedural Three.js blocky character rig builder for BOTH R6 and R15.
 * Never labels an R6 rig as R15. Every limb sits inside a named joint pivot.
 */

export interface BuiltCharacterRig {
  characterId: string;
  rigType: RigType;
  root: THREE.Group;
  pivots: Record<string, THREE.Group>;
  parts: Record<string, THREE.Mesh>;
  handSocket: THREE.Object3D;
  faceMesh: THREE.Mesh;
  faceMaterial?: THREE.MeshBasicMaterial;
  currentExpression: FaceExpression;
  setExpression(expr: FaceExpression): void;
  dispose(): void;
}

function makeBevelBoxGeometry(w: number, h: number, d: number): THREE.BufferGeometry {
  // Keep lightweight crisp box geometry for reliability across Node tests and software WebGL
  const geom = new THREE.BoxGeometry(w, h, d);
  geom.computeBoundingBox();
  return geom;
}

function resolveColor(spec: CharacterSpec, slot: 'skin' | 'shirt' | 'pants' | 'shoe'): string {
  switch (slot) {
    case 'skin':
      return spec.appearance.skinColor;
    case 'shirt':
      return spec.appearance.shirtColor;
    case 'pants':
      return spec.appearance.pantsColor;
    case 'shoe':
      return spec.appearance.shoeColor ?? spec.appearance.pantsColor;
  }
}

function buildHair(spec: CharacterSpec, headMesh: THREE.Mesh): void {
  const style = spec.appearance.hairStyle;
  if (style === 'none') return;
  const mat = new THREE.MeshStandardMaterial({
    color: spec.appearance.hairColor,
    roughness: 0.65,
    metalness: 0.02,
  });

  const cap = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.42, 1.34), mat);
  cap.position.set(0, 0.56, 0.02);
  cap.name = 'HairCap';
  cap.castShadow = true;
  headMesh.add(cap);

  if (style === 'bob-blocky') {
    const leftSide = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.85, 1.24), mat);
    leftSide.position.set(-0.62, 0.08, 0.1);
    const rightSide = leftSide.clone();
    rightSide.position.x = 0.62;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.92, 0.3), mat);
    back.position.set(0, 0.06, 0.56);
    headMesh.add(leftSide, rightSide, back);
  } else if (style === 'short-spiky') {
    for (let i = -1; i <= 1; i++) {
      const spike = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.45), mat);
      spike.position.set(i * 0.34, 0.82, -0.15);
      spike.rotation.x = -0.35;
      headMesh.add(spike);
    }
  } else if (style === 'ponytail') {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.95, 0.38), mat);
    tail.position.set(0, 0.1, 0.72);
    tail.rotation.x = 0.25;
    headMesh.add(tail);
  } else if (style === 'curly-blocky') {
    for (const [x, y, z] of [
      [-0.45, 0.8, -0.2],
      [0.45, 0.8, -0.2],
      [0, 0.85, 0.25],
      [-0.65, 0.4, 0.1],
      [0.65, 0.4, 0.1],
    ]) {
      const puff = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), mat);
      puff.position.set(x, y, z);
      headMesh.add(puff);
    }
  } else if (style === 'beanie') {
    const cuff = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.22, 1.4), mat);
    cuff.position.set(0, 0.42, 0);
    const dome = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 1.3), mat);
    dome.position.set(0, 0.7, 0);
    headMesh.add(cuff, dome);
  }
}

function buildAccessory(
  acc: CharacterSpec['appearance']['accessories'][number],
  headMesh: THREE.Mesh,
  torsoMesh: THREE.Mesh,
  handSocket: THREE.Object3D
): void {
  const mat = new THREE.MeshStandardMaterial({
    color: acc.color,
    roughness: 0.45,
    metalness: acc.type === 'glasses' || acc.type === 'badge' || acc.type === 'watch' ? 0.5 : 0.05,
  });

  if (acc.type === 'backpack') {
    const pack = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.65, 0.65), mat);
    pack.position.set(0, 0.05, 0.82);
    pack.name = 'Accessory_backpack';
    pack.castShadow = true;
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.65, 0.25), mat);
    pocket.position.set(0, -0.35, 0.35);
    pack.add(pocket);
    torsoMesh.add(pack);
  } else if (acc.type === 'cap') {
    const crown = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.5, 1.42), mat);
    crown.position.set(0, 0.68, 0);
    crown.name = 'Accessory_cap';
    const brim = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.12, 0.78), mat);
    brim.position.set(0, 0.45, -0.82);
    headMesh.add(crown, brim);
  } else if (acc.type === 'glasses') {
    const frameL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.1), mat);
    frameL.position.set(-0.26, 0.08, -0.64);
    const frameR = frameL.clone();
    frameR.position.x = 0.26;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.08), mat);
    bridge.position.set(0, 0.1, -0.64);
    headMesh.add(frameL, frameR, bridge);
  } else if (acc.type === 'scarf') {
    const wrap = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.3, 1.15), mat);
    wrap.position.set(0, 0.86, 0);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.9, 0.16), mat);
    tail.position.set(0.36, 0.35, -0.56);
    torsoMesh.add(wrap, tail);
  } else if (acc.type === 'headphones') {
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 0.22), mat);
    band.position.set(0, 0.76, 0);
    const cupL = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.18, 12), mat);
    cupL.rotation.z = Math.PI / 2;
    cupL.position.set(-0.68, 0.05, 0);
    const cupR = cupL.clone();
    cupR.position.x = 0.68;
    headMesh.add(band, cupL, cupR);
  } else if (acc.type === 'badge') {
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.08), mat);
    badge.position.set(-0.5, 0.35, -0.53);
    torsoMesh.add(badge);
  } else if (acc.type === 'notebook') {
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 0.16), mat);
    book.position.set(0, 0, -0.2);
    handSocket.add(book);
  } else if (acc.type === 'hat') {
    const brim = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 1.9), mat);
    brim.position.set(0, 0.58, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.55, 1.25), mat);
    top.position.set(0, 0.88, 0);
    headMesh.add(brim, top);
  }
}

export function buildCharacterRig(spec: CharacterSpec): BuiltCharacterRig {
  const root = new THREE.Group();
  root.name = `Character_${spec.characterId}`;
  root.userData = { characterId: spec.characterId, rigType: spec.rig };

  const hrp = new THREE.Group();
  hrp.name = 'HumanoidRootPart';
  root.add(hrp);

  const pivots: Record<string, THREE.Group> = { HumanoidRootPart: hrp };
  const parts: Record<string, THREE.Mesh> = {};
  const partDefs = getPartsForRig(spec.rig);

  // Track world pivot positions so child pivots get exact local offsets relative to their parent pivot
  const pivotWorldPos: Record<string, [number, number, number]> = {
    HumanoidRootPart: [0, 0, 0],
  };

  for (const def of partDefs) {
    const parentGroup = pivots[def.parent];
    if (!parentGroup) {
      throw new Error(`Invalid rig hierarchy: parent "${def.parent}" missing for "${def.name}"`);
    }
    const parentPos = pivotWorldPos[def.parent] ?? [0, 0, 0];

    const pivot = new THREE.Group();
    pivot.name = `${def.name}Pivot`;
    if (def.name === 'Torso' && spec.rig === 'R6') {
      // Keep torso pivot at (0, 3, 0) while part center sits at (0, 0, 0) relative to pivot
      pivot.position.set(def.pivotWorld[0] - parentPos[0], def.pivotWorld[1] - parentPos[1], def.pivotWorld[2] - parentPos[2]);
    } else {
      pivot.position.set(def.pivotWorld[0] - parentPos[0], def.pivotWorld[1] - parentPos[1], def.pivotWorld[2] - parentPos[2]);
    }
    parentGroup.add(pivot);
    pivots[def.name] = pivot;
    pivotWorldPos[def.name] = [...def.pivotWorld];

    const geom = def.isCylinder
      ? new THREE.CylinderGeometry(def.size[0] * 0.5, def.size[0] * 0.5, def.size[1], 18)
      : makeBevelBoxGeometry(def.size[0], def.size[1], def.size[2]);

    const mat = new THREE.MeshStandardMaterial({
      color: resolveColor(spec, def.colorSlot),
      roughness: spec.appearance.material.roughness,
      metalness: spec.appearance.material.metalness,
    });

    const mesh = new THREE.Mesh(geom, mat);
    mesh.name = def.name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    if (def.name === 'Torso' && spec.rig === 'R6') {
      mesh.position.set(0, 0, 0);
    } else {
      mesh.position.set(def.localCenter[0], def.localCenter[1], def.localCenter[2]);
    }

    pivot.add(mesh);
    parts[def.name] = mesh;
  }

  // Head hair + expression decal plane facing -Z (front)
  const headMesh = parts.Head;
  const torsoMesh = spec.rig === 'R15' ? parts.UpperTorso : parts.Torso;
  const hasCapOrHat = spec.appearance.accessories.some((a) => a.type === 'cap' || a.type === 'hat');
  if (!hasCapOrHat || spec.appearance.hairStyle !== 'short-spiky') {
    buildHair(spec, headMesh);
  }

  let faceTexture: THREE.CanvasTexture | undefined;
  let faceCanvas: HTMLCanvasElement | undefined;
  let faceMaterial: THREE.MeshBasicMaterial | undefined;

  if (typeof document !== 'undefined') {
    faceCanvas = document.createElement('canvas');
    faceCanvas.width = 256;
    faceCanvas.height = 256;
    drawFaceToCanvas(faceCanvas, spec.expressions.defaultFace);
    faceTexture = new THREE.CanvasTexture(faceCanvas);
    faceTexture.colorSpace = THREE.SRGBColorSpace;
    faceMaterial = new THREE.MeshBasicMaterial({
      map: faceTexture,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
  } else {
    faceMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
  }

  const faceMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.02), faceMaterial);
  faceMesh.name = 'FaceDecal';
  faceMesh.position.set(0, 0, -0.618);
  faceMesh.rotation.y = Math.PI;
  headMesh.add(faceMesh);

  // Hand socket for held props
  const handSocket = new THREE.Object3D();
  handSocket.name = 'HandSocket';
  if (spec.rig === 'R15') {
    handSocket.position.set(0, -0.25, -0.3);
    parts.RightHand.add(handSocket);
  } else {
    handSocket.position.set(0, -0.95, -0.35);
    parts.RightArm.add(handSocket);
  }

  for (const acc of spec.appearance.accessories) {
    buildAccessory(acc, headMesh, torsoMesh, handSocket);
  }

  let currentExpression: FaceExpression = spec.expressions.defaultFace;

  const setExpression = (expr: FaceExpression): void => {
    if (expr === currentExpression) return;
    currentExpression = expr;
    if (faceCanvas && faceTexture) {
      drawFaceToCanvas(faceCanvas, expr);
      faceTexture.needsUpdate = true;
    }
  };

  const dispose = (): void => {
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          for (const m of obj.material) m.dispose();
        } else {
          obj.material.dispose();
        }
      }
    });
    faceTexture?.dispose();
  };

  return {
    characterId: spec.characterId,
    rigType: spec.rig,
    root,
    pivots,
    parts,
    handSocket,
    faceMesh,
    faceMaterial,
    currentExpression,
    setExpression,
    dispose,
  };
}

export function validateCharacterRig(rig: BuiltCharacterRig, expectedRig: RigType): ValidationResult {
  const issues: ValidationIssue[] = [];
  const expectedDefs = getPartsForRig(expectedRig);

  if (rig.rigType !== expectedRig) {
    issues.push({
      severity: 'error',
      code: 'RIG_TYPE_MISMATCH',
      message: `Expected rig ${expectedRig}, got ${rig.rigType}.`,
    });
  }

  const actualPartCount = Object.keys(rig.parts).length;
  if (actualPartCount !== expectedDefs.length) {
    issues.push({
      severity: 'error',
      code: 'PART_COUNT_MISMATCH',
      message: `Rig ${expectedRig} expects ${expectedDefs.length} body parts, found ${actualPartCount}.`,
    });
  }

  for (const def of expectedDefs) {
    const mesh = rig.parts[def.name];
    if (!mesh) {
      issues.push({
        severity: 'error',
        code: 'MISSING_BODY_PART',
        message: `Missing required ${expectedRig} body part "${def.name}".`,
      });
      continue;
    }
    if (!rig.pivots[def.name]) {
      issues.push({
        severity: 'error',
        code: 'MISSING_PIVOT',
        message: `Missing joint pivot for "${def.name}".`,
      });
    }
    const parentPivot = rig.pivots[def.parent];
    if (!parentPivot || rig.pivots[def.name].parent !== parentPivot) {
      issues.push({
        severity: 'error',
        code: 'BROKEN_HIERARCHY',
        message: `Part "${def.name}" pivot is not parented under "${def.parent}".`,
      });
    }
  }

  // Verify grounded scale: compute world bounding box of body parts
  rig.root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  for (const mesh of Object.values(rig.parts)) {
    box.expandByObject(mesh);
  }
  const height = box.max.y - box.min.y;
  if (Math.abs(box.min.y) > 0.15) {
    issues.push({
      severity: 'error',
      code: 'NOT_GROUNDED',
      message: `Character feet should sit near Y=0; got min.y=${box.min.y.toFixed(3)}.`,
    });
  }
  if (height < 4.5 || height > 6.0) {
    issues.push({
      severity: 'error',
      code: 'INVALID_SCALE',
      message: `Character height ${height.toFixed(2)} studs outside expected range (4.5–6.0).`,
    });
  }

  return {
    valid: !issues.some((i) => i.severity === 'error'),
    issues,
  };
}
