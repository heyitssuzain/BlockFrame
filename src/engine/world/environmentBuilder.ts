import * as THREE from 'three';
import { createSeededRng, randRange } from '../../core/prng.js';
import type { SceneEnvironment, SceneProp, Vec3 } from '../../core/types.js';
import {
  createChalkboardTexture,
  createCheckerTileTexture,
  createSignTexture,
  createStudBumpTexture,
} from './textures.js';

/**
 * Modular procedural 3D environment builder with deterministic seeding,
 * collision bounding boxes, interactive props (locker doors, pencils, desks),
 * and removable camera-aware walls.
 */

export interface CollisionBox {
  id: string;
  min: Vec3;
  max: Vec3;
  isSolid: boolean;
}

export interface BuiltEnvironment {
  preset: string;
  group: THREE.Group;
  props: Map<string, THREE.Object3D>;
  interactivePivots: Map<string, THREE.Object3D>;
  colliders: CollisionBox[];
  textures: THREE.Texture[];
  dispose(): void;
}

function recordCollider(colliders: CollisionBox[], id: string, obj: THREE.Object3D): void {
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  if (!box.isEmpty()) {
    colliders.push({
      id,
      min: [Number(box.min.x.toFixed(3)), Number(box.min.y.toFixed(3)), Number(box.min.z.toFixed(3))],
      max: [Number(box.max.x.toFixed(3)), Number(box.max.y.toFixed(3)), Number(box.max.z.toFixed(3))],
      isSolid: true,
    });
  }
}

function buildLocker(
  color: string,
  label: string,
  isHero: boolean
): { group: THREE.Group; doorPivot: THREE.Group } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color,
    roughness: 0.34,
    metalness: 0.5,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#222832',
    roughness: 0.55,
    metalness: 0.3,
  });

  // Back + sides + top + bottom frame so opening door reveals real interior!
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.0, 6.2, 0.16), bodyMat);
  back.position.set(0, 3.1, -0.82);
  back.castShadow = true;
  back.receiveShadow = true;

  const left = new THREE.Mesh(new THREE.BoxGeometry(0.16, 6.2, 1.8), bodyMat);
  left.position.set(-0.92, 3.1, 0);
  left.castShadow = true;

  const right = left.clone();
  right.position.x = 0.92;

  const top = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.22, 1.8), bodyMat);
  top.position.set(0, 6.09, 0);
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.28, 1.8), trimMat);
  bottom.position.set(0, 0.14, 0);
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.12, 1.55), bodyMat);
  shelf.position.set(0, 4.35, -0.05);

  group.add(back, left, right, top, bottom, shelf);

  // Hinged door pivot on left edge
  const doorPivot = new THREE.Group();
  doorPivot.name = `DoorPivot_${label}`;
  doorPivot.position.set(-0.92, 3.1, 0.85);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.86, 5.72, 0.14), bodyMat);
  door.position.set(0.93, 0, 0);
  door.castShadow = true;
  door.receiveShadow = true;
  doorPivot.add(door);

  // Vents
  for (let i = 0; i < 3; i++) {
    const vent = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.11, 0.06), trimMat);
    vent.position.set(0.93, 1.85 - i * 0.24, 0.09);
    doorPivot.add(vent);
  }
  // Handle
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.16), trimMat);
  handle.position.set(1.62, 0.05, 0.1);
  doorPivot.add(handle);

  // Number plate
  const plateTex = createSignTexture(label, isHero ? '#f5c542' : '#dfe6ef', '#1a202c', 128, 64);
  const plateMat = plateTex
    ? new THREE.MeshBasicMaterial({ map: plateTex })
    : new THREE.MeshStandardMaterial({ color: isHero ? '#f5c542' : '#dfe6ef' });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.34), plateMat);
  plate.position.set(0.93, 2.35, 0.085);
  doorPivot.add(plate);

  group.add(doorPivot);
  return { group, doorPivot };
}

function buildYellowPencil(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.11 * scale, 1.8 * scale, 6),
    new THREE.MeshStandardMaterial({ color: '#f6c93b', roughness: 0.42 })
  );
  body.rotation.z = Math.PI / 2;
  body.castShadow = true;
  const eraser = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11 * scale, 0.11 * scale, 0.22 * scale, 8),
    new THREE.MeshStandardMaterial({ color: '#e2889b', roughness: 0.7 })
  );
  eraser.rotation.z = Math.PI / 2;
  eraser.position.x = -1.01 * scale;
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.11 * scale, 0.34 * scale, 6),
    new THREE.MeshStandardMaterial({ color: '#e8c499', roughness: 0.7 })
  );
  tip.rotation.z = -Math.PI / 2;
  tip.position.x = 1.07 * scale;
  g.add(body, eraser, tip);
  return g;
}

function buildDesk(color = '#b88b5a'): THREE.Group {
  const g = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({ color, roughness: 0.68 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#3b4252', roughness: 0.5, metalness: 0.4 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.25, 2.4), topMat);
  top.position.set(0, 2.4, 0);
  top.castShadow = true;
  top.receiveShadow = true;
  g.add(top);
  for (const [x, z] of [
    [-1.55, -0.95],
    [1.55, -0.95],
    [-1.55, 0.95],
    [1.55, 0.95],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.35, 0.18), legMat);
    leg.position.set(x, 1.175, z);
    leg.castShadow = true;
    g.add(leg);
  }
  return g;
}

function buildChair(color = '#4a6585'): THREE.Group {
  const g = new THREE.Group();
  const seatMat = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#2b303a', roughness: 0.45, metalness: 0.45 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.22, 1.8), seatMat);
  seat.position.set(0, 1.45, 0);
  seat.castShadow = true;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.65, 0.2), seatMat);
  back.position.set(0, 2.35, 0.8);
  back.castShadow = true;
  g.add(seat, back);
  for (const [x, z] of [
    [-0.8, -0.75],
    [0.8, -0.75],
    [-0.8, 0.75],
    [0.8, 0.75],
  ]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.42, 0.14), legMat);
    leg.position.set(x, 0.71, z);
    g.add(leg);
  }
  return g;
}

function buildTree(rng: () => number): THREE.Group {
  const g = new THREE.Group();
  const trunkH = randRange(rng, 4.2, 5.8);
  const trunk = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, trunkH, 1.1),
    new THREE.MeshStandardMaterial({ color: '#6b472b', roughness: 0.88 })
  );
  trunk.position.set(0, trunkH / 2, 0);
  trunk.castShadow = true;
  const leafColor = rng() > 0.5 ? '#3e8e4e' : '#4a9b56';
  const leafMat = new THREE.MeshStandardMaterial({ color: leafColor, roughness: 0.8 });
  const crown1 = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.6, 4.4), leafMat);
  crown1.position.set(0, trunkH + 1.1, 0);
  crown1.castShadow = true;
  const crown2 = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.0, 3.0), leafMat);
  crown2.position.set(0, trunkH + 2.9, 0);
  crown2.castShadow = true;
  g.add(trunk, crown1, crown2);
  return g;
}

function buildStreetLamp(): THREE.Group {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#2b323d', roughness: 0.4, metalness: 0.65 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 11, 8), poleMat);
  pole.position.set(0, 5.5, 0);
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.25, 0.25), poleMat);
  arm.position.set(1.0, 10.8, 0);
  const lamp = new THREE.Mesh(
    new THREE.BoxGeometry(0.95, 0.35, 0.65),
    new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffcf70', emissiveIntensity: 0.8 })
  );
  lamp.position.set(2.0, 10.55, 0);
  g.add(pole, arm, lamp);
  return g;
}

export function buildProceduralEnvironment(
  env: SceneEnvironment,
  sceneProps: SceneProp[] = [],
  seed = 101
): BuiltEnvironment {
  const rng = createSeededRng(seed, env.preset);
  const group = new THREE.Group();
  group.name = `Environment_${env.preset}`;
  const props = new Map<string, THREE.Object3D>();
  const interactivePivots = new Map<string, THREE.Object3D>();
  const colliders: CollisionBox[] = [];
  const textures: THREE.Texture[] = [];

  const { width, height, depth } = env.dimensions;
  const removable = new Set(env.removableWalls ?? []);
  const studBump = createStudBumpTexture();
  if (studBump) textures.push(studBump);

  const wallMat = new THREE.MeshStandardMaterial({ color: '#d8dde5', roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#4d5b70', roughness: 0.65 });
  const ceilMat = new THREE.MeshStandardMaterial({ color: '#e6eaf0', roughness: 0.9 });

  // Ground / Floor
  let floorMat: THREE.MeshStandardMaterial;
  if (env.preset === 'school-hallway' || env.preset === 'classroom' || env.preset === 'shop') {
    const tileTex = createCheckerTileTexture('#dde2e8', '#b8c3d1', 256, Math.max(2, Math.round(width / 4)), Math.max(2, Math.round(depth / 4)));
    if (tileTex) textures.push(tileTex);
    floorMat = new THREE.MeshStandardMaterial(tileTex ? { map: tileTex, color: '#ffffff', roughness: 0.78 } : { color: '#cfd6df', roughness: 0.78 });
  } else if (env.preset === 'house-room') {
    floorMat = new THREE.MeshStandardMaterial({ color: '#a57c55', roughness: 0.75 });
  } else if (env.preset === 'street') {
    floorMat = new THREE.MeshStandardMaterial(studBump ? { color: '#434a54', roughness: 0.9, bumpMap: studBump, bumpScale: 0.025 } : { color: '#434a54', roughness: 0.9 });
  } else {
    floorMat = new THREE.MeshStandardMaterial(studBump ? { color: '#589c56', roughness: 0.88, bumpMap: studBump, bumpScale: 0.04 } : { color: '#589c56', roughness: 0.88 });
  }

  const floor = new THREE.Mesh(new THREE.BoxGeometry(width, 0.5, depth), floorMat);
  floor.name = 'Floor';
  floor.position.set(0, env.floorY - 0.25, 0);
  floor.receiveShadow = true;
  group.add(floor);
  recordCollider(colliders, 'floor', floor);

  // Preset-specific architecture
  if (env.preset === 'school-hallway' || env.preset === 'classroom' || env.preset === 'house-room' || env.preset === 'shop') {
    if (!removable.has('wall_north')) {
      const wn = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.6), wallMat);
      wn.name = 'wall_north';
      wn.position.set(0, height / 2, -depth / 2);
      wn.receiveShadow = true;
      group.add(wn);
      recordCollider(colliders, 'wall_north', wn);
    }
    if (!removable.has('wall_south')) {
      const ws = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.6), wallMat);
      ws.name = 'wall_south';
      ws.position.set(0, height / 2, depth / 2);
      ws.receiveShadow = true;
      group.add(ws);
      recordCollider(colliders, 'wall_south', ws);
    }
    if (!removable.has('wall_west')) {
      const ww = new THREE.Mesh(new THREE.BoxGeometry(0.6, height, depth), wallMat);
      ww.name = 'wall_west';
      ww.position.set(-width / 2, height / 2, 0);
      ww.receiveShadow = true;
      group.add(ww);
      const baseboard = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.6, depth), trimMat);
      baseboard.position.set(-width / 2 + 0.06, 0.3, 0);
      group.add(baseboard);
      recordCollider(colliders, 'wall_west', ww);
    }
    if (!removable.has('wall_east')) {
      const we = new THREE.Mesh(new THREE.BoxGeometry(0.6, height, depth), wallMat);
      we.name = 'wall_east';
      we.position.set(width / 2, height / 2, 0);
      we.receiveShadow = true;
      group.add(we);
      const baseboard = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.6, depth), trimMat);
      baseboard.position.set(width / 2 - 0.06, 0.3, 0);
      group.add(baseboard);
      recordCollider(colliders, 'wall_east', we);
    }
    if (!removable.has('ceiling')) {
      const ceil = new THREE.Mesh(new THREE.BoxGeometry(width, 0.4, depth), ceilMat);
      ceil.name = 'ceiling';
      ceil.position.set(0, height + 0.2, 0);
      group.add(ceil);
    }
  }

  if (env.preset === 'school-hallway') {
    // Overhead fluorescent strips & EXIT sign
    const stripMat = new THREE.MeshStandardMaterial({ color: '#f4f8ff', emissive: '#e6f0ff', emissiveIntensity: 0.7 });
    for (let z = -depth / 2 + 6; z <= depth / 2 - 6; z += 10) {
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.22, 1.1), stripMat);
      fixture.position.set(0, height - 0.15, z);
      group.add(fixture);
    }
    const exitTex = createSignTexture('EXIT', '#b83227', '#f7f9fc', 256, 96);
    if (exitTex) {
      textures.push(exitTex);
      const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.0), new THREE.MeshBasicMaterial({ map: exitTex }));
      exitSign.position.set(0, height - 1.7, -depth / 2 + 0.36);
      group.add(exitSign);
    }
    // Wall stripe for classic school hallway vibe
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#456896', roughness: 0.6 });
    const stripeW = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, depth), stripeMat);
    stripeW.position.set(-width / 2 + 0.34, 6.75, 0);
    const stripeE = stripeW.clone();
    stripeE.position.x = width / 2 - 0.34;
    group.add(stripeW, stripeE);
  } else if (env.preset === 'classroom') {
    const cbTex = createChalkboardTexture(['PERIOD 3 - SCIENCE', '1. Check Locker #14', '2. Keep Pencils Safe']);
    if (cbTex) textures.push(cbTex);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(10, 4.2, 0.22),
      new THREE.MeshStandardMaterial(cbTex ? { map: cbTex, color: '#ffffff', roughness: 0.85 } : { color: '#244533', roughness: 0.85 })
    );
    board.position.set(0, 5.2, -depth / 2 + 0.42);
    group.add(board);
    for (let r = 0; r < 2; r++) {
      for (let c = -1; c <= 1; c++) {
        const d = buildDesk();
        d.position.set(c * 5.2, 0, -2 + r * 5.2);
        const ch = buildChair();
        ch.position.set(c * 5.2, 0, -0.3 + r * 5.2);
        group.add(d, ch);
      }
    }
  } else if (env.preset === 'house-room') {
    const rug = new THREE.Mesh(
      new THREE.BoxGeometry(10, 0.08, 7),
      new THREE.MeshStandardMaterial({ color: '#8f4f4c', roughness: 0.92 })
    );
    rug.position.set(0, 0.04, -1);
    rug.receiveShadow = true;
    const sofa = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.8, 2.8),
      new THREE.MeshStandardMaterial({ color: '#456078', roughness: 0.82 })
    );
    sofa.position.set(0, 0.9, -4.5);
    sofa.castShadow = true;
    const back = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 2.4, 0.7),
      new THREE.MeshStandardMaterial({ color: '#395066', roughness: 0.82 })
    );
    back.position.set(0, 2.0, -5.55);
    group.add(rug, sofa, back);
    recordCollider(colliders, 'sofa', sofa);
  } else if (env.preset === 'street') {
    const swMat = new THREE.MeshStandardMaterial({ color: '#b7bec8', roughness: 0.85 });
    const swL = new THREE.Mesh(new THREE.BoxGeometry(6, 0.45, depth), swMat);
    swL.position.set(-width / 2 + 3, 0.225, 0);
    swL.receiveShadow = true;
    const swR = swL.clone();
    swR.position.x = width / 2 - 3;
    group.add(swL, swR);
    // Dashed center stripes offset +0.02 Y to avoid Z-fighting
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#f2c94c', roughness: 0.7 });
    for (let z = -depth / 2 + 4; z < depth / 2 - 4; z += 5.5) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, 2.6), stripeMat);
      dash.position.set(0, 0.02, z);
      group.add(dash);
    }
    for (let z = -12; z <= 12; z += 12) {
      const lamp = buildStreetLamp();
      lamp.position.set(-width / 2 + 4.8, 0.45, z);
      group.add(lamp);
    }
  } else if (env.preset === 'shop') {
    const counter = new THREE.Mesh(
      new THREE.BoxGeometry(10, 3.0, 2.2),
      new THREE.MeshStandardMaterial({ color: '#d48b57', roughness: 0.65 })
    );
    counter.position.set(0, 1.5, -5);
    counter.castShadow = true;
    group.add(counter);
    recordCollider(colliders, 'counter', counter);
    const signTex = createSignTexture('BLOCKY SHOP', '#2c698d', '#f5f8fc', 512, 128);
    if (signTex) {
      textures.push(signTex);
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(8, 2), new THREE.MeshBasicMaterial({ map: signTex }));
      sign.position.set(0, 7.6, -depth / 2 + 0.42);
      group.add(sign);
    }
  } else if (env.preset === 'park-outdoor') {
    const pathMesh = new THREE.Mesh(
      new THREE.BoxGeometry(6, 0.08, depth),
      new THREE.MeshStandardMaterial({ color: '#c4ba9b', roughness: 0.88 })
    );
    pathMesh.position.set(0, 0.04, 0);
    pathMesh.receiveShadow = true;
    group.add(pathMesh);
    for (let i = 0; i < 6; i++) {
      const tree = buildTree(rng);
      const side = i % 2 === 0 ? -1 : 1;
      tree.position.set(side * randRange(rng, 7, 13), 0, -14 + i * 5.2);
      group.add(tree);
      recordCollider(colliders, `tree_${i}`, tree);
    }
  }

  // Modular additions (e.g., locker bays)
  for (const mod of env.modules ?? []) {
    if (mod.type === 'locker-bay') {
      const side = mod.side ?? 'west';
      const startZ = mod.startZ ?? -12;
      const xPos = side === 'west' ? -width / 2 + 1.25 : width / 2 - 1.25;
      const rotY = side === 'west' ? Math.PI / 2 : -Math.PI / 2;
      for (let i = 0; i < mod.count; i++) {
        const num = String((side === 'west' ? 11 : 21) + i);
        const locker = buildLocker(mod.color ?? '#456896', num, false);
        locker.group.position.set(xPos, env.floorY, startZ + i * 2.1);
        locker.group.rotation.y = rotY;
        locker.group.name = `Locker_${num}`;
        group.add(locker.group);
        recordCollider(colliders, `locker_${num}`, locker.group);
      }
    }
  }

  // Scene-explicit props
  for (const propSpec of sceneProps) {
    let propObj: THREE.Object3D;
    if (propSpec.type === 'hero-locker') {
      const built = buildLocker(propSpec.color ?? '#d9534f', '14', true);
      propObj = built.group;
      interactivePivots.set(propSpec.propId, built.doorPivot);
      // Put a tiny mysterious note inside the hero locker
      const note = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.04, 0.85),
        new THREE.MeshStandardMaterial({ color: '#f7f4e8', roughness: 0.9 })
      );
      note.position.set(0, 4.44, -0.1);
      built.group.add(note);
    } else if (propSpec.type === 'pencil') {
      propObj = buildYellowPencil(propSpec.scale);
    } else if (propSpec.type === 'desk') {
      propObj = buildDesk(propSpec.color);
    } else if (propSpec.type === 'chair') {
      propObj = buildChair(propSpec.color);
    } else if (propSpec.type === 'streetlamp') {
      propObj = buildStreetLamp();
    } else {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(1.4 * propSpec.scale, 1.4 * propSpec.scale, 1.4 * propSpec.scale),
        new THREE.MeshStandardMaterial({ color: propSpec.color ?? '#d98a4a', roughness: 0.55 })
      );
      mesh.position.y = 0.7 * propSpec.scale;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      propObj = new THREE.Group();
      propObj.add(mesh);
    }

    propObj.name = `Prop_${propSpec.propId}`;
    propObj.position.set(propSpec.position[0], propSpec.position[1], propSpec.position[2]);
    propObj.rotation.y = THREE.MathUtils.degToRad(propSpec.rotationY);
    group.add(propObj);
    props.set(propSpec.propId, propObj);
    recordCollider(colliders, propSpec.propId, propObj);
  }

  const dispose = (): void => {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    for (const tex of textures) tex.dispose();
  };

  return { preset: env.preset, group, props, interactivePivots, colliders, textures, dispose };
}
