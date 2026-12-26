import * as THREE from 'three';
import type {
  LightingMood,
  LightingPreset,
  PracticalLightSpec,
  QualityTier,
  SceneLighting,
  Vec3,
} from '../../core/types.js';
import { QUALITY_PRESETS } from '../../core/types.js';

/**
 * Reusable cinematic lighting director & classic plastic/architectural material helpers.
 * Supports key + fill + rim + hemisphere ambient + practical point/spot lights,
 * 10 lighting presets, 10 story-driven mood profiles, and location consistency.
 */

export interface LightingPresetDef {
  id: LightingPreset;
  backgroundColor: string;
  keyColor: string;
  keyIntensity: number;
  keyPosition: Vec3;
  fillColor?: string;
  fillIntensity?: number;
  fillPosition?: Vec3;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  rimPosition: Vec3;
  fog: { color: string; near: number; far: number };
  exposure: number;
}

export const LIGHTING_MOOD_PROFILES: Record<LightingMood, { preset: LightingPreset; overrides: Partial<LightingPresetDef> }> = {
  'warm-welcoming': {
    preset: 'interior-warm',
    overrides: { keyColor: '#ffdfb0', keyIntensity: 2.35, hemiIntensity: 0.95, rimColor: '#ffd194', rimIntensity: 0.72, exposure: 1.06 },
  },
  'cold-isolated': {
    preset: 'night',
    overrides: { backgroundColor: '#132033', keyColor: '#98bef2', keyIntensity: 1.65, hemiSky: '#3b5885', hemiIntensity: 0.55, rimColor: '#c4e0ff', rimIntensity: 0.95, exposure: 1.05 },
  },
  suspenseful: {
    preset: 'mystery',
    overrides: { backgroundColor: '#141d2c', keyColor: '#b7cef2', keyIntensity: 1.9, hemiIntensity: 0.58, rimColor: '#f5a94c', rimIntensity: 1.15, fog: { color: '#141d2c', near: 18, far: 62 }, exposure: 1.06 },
  },
  mysterious: {
    preset: 'mystery',
    overrides: { keyColor: '#c7dcf9', keyIntensity: 2.05, hemiIntensity: 0.72, rimColor: '#f7b963', rimIntensity: 1.1, fog: { color: '#1c2a42', near: 20, far: 68 }, exposure: 1.07 },
  },
  emotional: {
    preset: 'sunset',
    overrides: { keyColor: '#ffc687', keyIntensity: 2.45, hemiSky: '#a8bceb', hemiGround: '#4a3d52', hemiIntensity: 0.8, rimColor: '#91c6ff', rimIntensity: 0.95, exposure: 1.04 },
  },
  dramatic: {
    preset: 'dramatic-spotlight',
    overrides: { keyColor: '#fff0cf', keyIntensity: 3.0, hemiIntensity: 0.48, rimColor: '#7ebcff', rimIntensity: 1.2, fog: { color: '#171c26', near: 18, far: 58 }, exposure: 1.07 },
  },
  playful: {
    preset: 'daylight',
    overrides: { keyColor: '#fff4dc', keyIntensity: 2.55, hemiIntensity: 1.08, rimColor: '#ffd99c', rimIntensity: 0.72, exposure: 1.06 },
  },
  comedic: {
    preset: 'soft-studio',
    overrides: { keyColor: '#fff8ea', keyIntensity: 2.25, hemiIntensity: 1.05, rimColor: '#d0e4ff', rimIntensity: 0.75, exposure: 1.04 },
  },
  peaceful: {
    preset: 'sunset',
    overrides: { keyColor: '#ffd9a8', keyIntensity: 2.15, hemiSky: '#ffd9be', hemiIntensity: 1.0, rimColor: '#c8e0ff', rimIntensity: 0.65, exposure: 1.05 },
  },
  'nighttime-cinematic': {
    preset: 'night',
    overrides: { backgroundColor: '#0e1729', keyColor: '#8eb8f5', keyIntensity: 1.55, hemiSky: '#294066', hemiIntensity: 0.56, rimColor: '#ffba66', rimIntensity: 1.15, fog: { color: '#0f192d', near: 20, far: 70 }, exposure: 1.1 },
  },
};

export const LIGHTING_PRESETS: Record<LightingPreset, LightingPresetDef> = {
  daylight: {
    id: 'daylight',
    backgroundColor: '#7cb4ec',
    keyColor: '#fff1d6',
    keyIntensity: 2.55,
    keyPosition: [18, 28, 20],
    fillColor: '#a7c8f2',
    fillIntensity: 0.5,
    fillPosition: [-14, 8, 12],
    hemiSky: '#bcd8ff',
    hemiGround: '#7a6b5a',
    hemiIntensity: 1.05,
    rimColor: '#cfe4ff',
    rimIntensity: 0.72,
    rimPosition: [-14, 14, -18],
    fog: { color: '#b7d3ef', near: 56, far: 170 },
    exposure: 1.05,
  },
  sunset: {
    id: 'sunset',
    backgroundColor: '#e89b6a',
    keyColor: '#ffc078',
    keyIntensity: 2.65,
    keyPosition: [22, 10, 14],
    fillColor: '#8fb4e8',
    fillIntensity: 0.48,
    fillPosition: [-16, 7, 10],
    hemiSky: '#ffd0a8',
    hemiGround: '#4f3d56',
    hemiIntensity: 0.85,
    rimColor: '#8cc8ff',
    rimIntensity: 0.88,
    rimPosition: [-18, 12, -16],
    fog: { color: '#df9d79', near: 44, far: 145 },
    exposure: 1.03,
  },
  night: {
    id: 'night',
    backgroundColor: '#101a2e',
    keyColor: '#89b3f0',
    keyIntensity: 1.45,
    keyPosition: [-14, 22, 12],
    fillColor: '#2c4166',
    fillIntensity: 0.35,
    fillPosition: [12, 6, 10],
    hemiSky: '#2f4570',
    hemiGround: '#1a1f2d',
    hemiIntensity: 0.62,
    rimColor: '#ffbc6b',
    rimIntensity: 1.05,
    rimPosition: [10, 8, -14],
    fog: { color: '#121d33', near: 24, far: 86 },
    exposure: 1.09,
  },
  'interior-warm': {
    id: 'interior-warm',
    backgroundColor: '#3a2d24',
    keyColor: '#ffdfb3',
    keyIntensity: 2.25,
    keyPosition: [8, 10, 10],
    fillColor: '#9ebce6',
    fillIntensity: 0.4,
    fillPosition: [-8, 5, 8],
    hemiSky: '#ffe7c7',
    hemiGround: '#6b5344',
    hemiIntensity: 0.92,
    rimColor: '#b5d2ff',
    rimIntensity: 0.72,
    rimPosition: [-8, 8, -10],
    fog: { color: '#3a2d24', near: 28, far: 84 },
    exposure: 1.06,
  },
  horror: {
    id: 'horror',
    backgroundColor: '#0e121a',
    keyColor: '#8fa3c4',
    keyIntensity: 1.25,
    keyPosition: [6, 12, 8],
    fillColor: '#1f2838',
    fillIntensity: 0.25,
    fillPosition: [-6, 4, 8],
    hemiSky: '#253042',
    hemiGround: '#14171f',
    hemiIntensity: 0.42,
    rimColor: '#d95555',
    rimIntensity: 0.95,
    rimPosition: [-8, 6, -12],
    fog: { color: '#0e121a', near: 14, far: 54 },
    exposure: 1.02,
  },
  mystery: {
    id: 'mystery',
    backgroundColor: '#1b2840',
    keyColor: '#c9ddfa',
    keyIntensity: 2.0,
    keyPosition: [8, 12, 10],
    fillColor: '#4e6f9e',
    fillIntensity: 0.38,
    fillPosition: [-7, 5, 9],
    hemiSky: '#5673a3',
    hemiGround: '#292e3d',
    hemiIntensity: 0.72,
    rimColor: '#f7b963',
    rimIntensity: 1.12,
    rimPosition: [-8, 7, -12],
    fog: { color: '#1b2840', near: 20, far: 72 },
    exposure: 1.08,
  },
  'school-interior': {
    id: 'school-interior',
    backgroundColor: '#c2cddb',
    keyColor: '#fff4df',
    keyIntensity: 2.15,
    keyPosition: [7, 11, 10],
    fillColor: '#b5d0f2',
    fillIntensity: 0.42,
    fillPosition: [-7, 5, 9],
    hemiSky: '#dbe7fa',
    hemiGround: '#7a7870',
    hemiIntensity: 0.95,
    rimColor: '#ffd49b',
    rimIntensity: 0.85,
    rimPosition: [-6, 8, -11],
    fog: { color: '#bcc8d9', near: 24, far: 78 },
    exposure: 1.04,
  },
  street: {
    id: 'street',
    backgroundColor: '#8eb8e5',
    keyColor: '#fff2d8',
    keyIntensity: 2.35,
    keyPosition: [16, 22, 18],
    fillColor: '#a6c7ed',
    fillIntensity: 0.42,
    fillPosition: [-14, 9, 14],
    hemiSky: '#cde2ff',
    hemiGround: '#6f6c66',
    hemiIntensity: 0.96,
    rimColor: '#ffd4a3',
    rimIntensity: 0.76,
    rimPosition: [-12, 12, -14],
    fog: { color: '#a5c5e6', near: 46, far: 140 },
    exposure: 1.05,
  },
  'dramatic-spotlight': {
    id: 'dramatic-spotlight',
    backgroundColor: '#161b25',
    keyColor: '#fff0d4',
    keyIntensity: 3.0,
    keyPosition: [3, 12, 5],
    fillColor: '#4c658f',
    fillIntensity: 0.3,
    fillPosition: [-7, 4, 8],
    hemiSky: '#3b4a69',
    hemiGround: '#1a1f29',
    hemiIntensity: 0.52,
    rimColor: '#89c0ff',
    rimIntensity: 1.15,
    rimPosition: [-6, 8, -8],
    fog: { color: '#161b25', near: 18, far: 60 },
    exposure: 1.06,
  },
  'soft-studio': {
    id: 'soft-studio',
    backgroundColor: '#d7dfe9',
    keyColor: '#fffbf2',
    keyIntensity: 2.1,
    keyPosition: [8, 12, 12],
    fillColor: '#c5d6eb',
    fillIntensity: 0.45,
    fillPosition: [-8, 6, 10],
    hemiSky: '#eef3fa',
    hemiGround: '#9aa1ad',
    hemiIntensity: 1.05,
    rimColor: '#ffffff',
    rimIntensity: 0.72,
    rimPosition: [-10, 9, -8],
    fog: { color: '#d7dfe9', near: 48, far: 145 },
    exposure: 1.02,
  },
};

export interface BuiltLightingRig {
  preset: LightingPresetDef;
  group: THREE.Group;
  keyLight: THREE.DirectionalLight;
  fillLight?: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  practicalLights: THREE.Light[];
  exposure: number;
  contrastRatio: number;
}

export function resolveLightingPreset(config?: SceneLighting): LightingPresetDef {
  const moodCfg = config?.mood ? LIGHTING_MOOD_PROFILES[config.mood] : undefined;
  const key = (config?.preset ?? moodCfg?.preset ?? 'school-interior') as LightingPreset;
  const base = LIGHTING_PRESETS[key] ?? LIGHTING_PRESETS['school-interior'];
  const mo = moodCfg?.overrides ?? {};
  return {
    ...base,
    ...mo,
    keyColor: config?.keyColor ?? mo.keyColor ?? base.keyColor,
    keyIntensity: config?.keyIntensity ?? mo.keyIntensity ?? base.keyIntensity,
    keyPosition: config?.keyPosition ?? mo.keyPosition ?? base.keyPosition,
    fillColor: config?.fillColor ?? mo.fillColor ?? base.fillColor,
    fillIntensity: config?.fillIntensity ?? mo.fillIntensity ?? base.fillIntensity,
    fillPosition: config?.fillPosition ?? mo.fillPosition ?? base.fillPosition,
    hemiSky: config?.hemiSky ?? mo.hemiSky ?? base.hemiSky,
    hemiGround: config?.hemiGround ?? mo.hemiGround ?? base.hemiGround,
    hemiIntensity: config?.hemiIntensity ?? mo.hemiIntensity ?? base.hemiIntensity,
    rimColor: config?.rimColor ?? mo.rimColor ?? base.rimColor,
    rimIntensity: config?.rimIntensity ?? mo.rimIntensity ?? base.rimIntensity,
    rimPosition: config?.rimPosition ?? mo.rimPosition ?? base.rimPosition,
    fog: config?.fog ?? mo.fog ?? base.fog,
    exposure: config?.exposure ?? mo.exposure ?? base.exposure,
  };
}

/**
 * Generates contextual practical light placements for an environment preset so rooms
 * have localized warmth/pools instead of uniform ambient flatness.
 */
export function generatePracticalLightsForEnvironment(
  envPreset: string,
  mood?: LightingMood
): PracticalLightSpec[] {
  const isMoody = mood === 'mysterious' || mood === 'suspenseful' || mood === 'dramatic' || mood === 'nighttime-cinematic';
  switch (envPreset) {
    case 'school-hallway':
      return [
        {
          id: 'hall-pool-hero',
          kind: 'point',
          color: isMoody ? '#ffd699' : '#f5f8ff',
          intensity: isMoody ? 26 : 16,
          position: [-1.5, 8.2, -2.5],
          distance: 18,
          decay: 1.7,
          castShadow: false,
        },
        {
          id: 'hall-pool-back',
          kind: 'point',
          color: '#cfe2ff',
          intensity: isMoody ? 14 : 10,
          position: [0.0, 8.2, -13.0],
          distance: 20,
          decay: 1.8,
          castShadow: false,
        },
      ];
    case 'house-room':
      return [
        {
          id: 'lamp-warm',
          kind: 'point',
          color: '#ffcf87',
          intensity: 24,
          position: [4.2, 5.4, -3.2],
          distance: 18,
          decay: 1.7,
          castShadow: false,
        },
      ];
    case 'street':
      return [
        {
          id: 'streetlamp-glow-1',
          kind: 'point',
          color: '#ffd080',
          intensity: isMoody ? 32 : 12,
          position: [-7.2, 10.2, 0],
          distance: 24,
          decay: 1.6,
          castShadow: false,
        },
      ];
    default:
      return [];
  }
}

export function applyLightingToScene(
  scene: THREE.Scene,
  config?: SceneLighting,
  quality: QualityTier = 'preview'
): BuiltLightingRig {
  const preset = resolveLightingPreset(config);
  const q = QUALITY_PRESETS[quality];
  const group = new THREE.Group();
  group.name = `Lighting_${preset.id}`;

  scene.background = new THREE.Color(preset.backgroundColor);
  scene.fog = new THREE.Fog(preset.fog.color, preset.fog.near, preset.fog.far);

  const hemiLight = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiIntensity);
  hemiLight.name = 'HemiFillLight';
  group.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(preset.keyColor, preset.keyIntensity);
  keyLight.name = 'KeyLight';
  keyLight.position.set(preset.keyPosition[0], preset.keyPosition[1], preset.keyPosition[2]);
  if (q.enableShadows) {
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = q.shadowMapSize;
    keyLight.shadow.mapSize.height = q.shadowMapSize;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 90;
    const frustum = 26;
    keyLight.shadow.camera.left = -frustum;
    keyLight.shadow.camera.right = frustum;
    keyLight.shadow.camera.top = frustum;
    keyLight.shadow.camera.bottom = -frustum;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.03;
  }
  group.add(keyLight);

  let fillLight: THREE.DirectionalLight | undefined;
  if (preset.fillIntensity && preset.fillIntensity > 0) {
    fillLight = new THREE.DirectionalLight(preset.fillColor ?? '#b5d0f2', preset.fillIntensity);
    fillLight.name = 'SideFillLight';
    const fp = preset.fillPosition ?? [-preset.keyPosition[0] * 0.8, 6, preset.keyPosition[2] * 0.8];
    fillLight.position.set(fp[0], fp[1], fp[2]);
    group.add(fillLight);
  }

  const rimLight = new THREE.DirectionalLight(preset.rimColor, preset.rimIntensity);
  rimLight.name = 'RimLight';
  rimLight.position.set(preset.rimPosition[0], preset.rimPosition[1], preset.rimPosition[2]);
  group.add(rimLight);

  const practicalLights: THREE.Light[] = [];
  for (const pl of config?.practicalLights ?? []) {
    if (pl.kind === 'spot') {
      const spot = new THREE.SpotLight(
        pl.color,
        pl.intensity,
        pl.distance,
        pl.angle ?? Math.PI / 5,
        pl.penumbra ?? 0.55,
        pl.decay
      );
      spot.name = `PracticalSpot_${pl.id}`;
      spot.position.set(pl.position[0], pl.position[1], pl.position[2]);
      if (pl.target) {
        spot.target.position.set(pl.target[0], pl.target[1], pl.target[2]);
        group.add(spot.target);
      }
      group.add(spot);
      practicalLights.push(spot);
    } else {
      const pt = new THREE.PointLight(pl.color, pl.intensity, pl.distance, pl.decay);
      pt.name = `PracticalPoint_${pl.id}`;
      pt.position.set(pl.position[0], pl.position[1], pl.position[2]);
      group.add(pt);
      practicalLights.push(pt);
    }
  }

  scene.add(group);
  const contrastRatio = Number((preset.keyIntensity / Math.max(0.25, preset.hemiIntensity)).toFixed(2));
  return { preset, group, keyLight, fillLight, hemiLight, rimLight, practicalLights, exposure: preset.exposure, contrastRatio };
}

export function createPlasticMaterial(
  color: string,
  opts?: { roughness?: number; metalness?: number; bumpMap?: THREE.Texture | null }
): THREE.MeshStandardMaterial {
  const params: THREE.MeshStandardMaterialParameters = {
    color,
    roughness: opts?.roughness ?? 0.38,
    metalness: opts?.metalness ?? 0.04,
  };
  if (opts?.bumpMap) {
    params.bumpMap = opts.bumpMap;
    params.bumpScale = 0.04;
  }
  return new THREE.MeshStandardMaterial(params);
}
