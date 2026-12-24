import * as THREE from 'three';
import type { LightingPreset, QualityTier, SceneLighting, Vec3 } from '../../core/types.js';
import { QUALITY_PRESETS } from '../../core/types.js';

/**
 * Reusable cinematic lighting presets & classic plastic/architectural material helpers.
 * Avoids blown-out whites, pure blacks, and excessive post-processing.
 */

export interface LightingPresetDef {
  id: LightingPreset;
  backgroundColor: string;
  keyColor: string;
  keyIntensity: number;
  keyPosition: Vec3;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  rimColor: string;
  rimIntensity: number;
  rimPosition: Vec3;
  fog: { color: string; near: number; far: number };
  exposure: number;
}

export const LIGHTING_PRESETS: Record<LightingPreset, LightingPresetDef> = {
  daylight: {
    id: 'daylight',
    backgroundColor: '#7cb4ec',
    keyColor: '#fff1d6',
    keyIntensity: 2.5,
    keyPosition: [18, 28, 20],
    hemiSky: '#bcd8ff',
    hemiGround: '#7a6b5a',
    hemiIntensity: 1.15,
    rimColor: '#b7d5ff',
    rimIntensity: 0.6,
    rimPosition: [-14, 14, -18],
    fog: { color: '#b7d3ef', near: 60, far: 180 },
    exposure: 1.05,
  },
  sunset: {
    id: 'sunset',
    backgroundColor: '#e89b6a',
    keyColor: '#ffc078',
    keyIntensity: 2.6,
    keyPosition: [22, 10, 14],
    hemiSky: '#ffd0a8',
    hemiGround: '#4f3d56',
    hemiIntensity: 0.95,
    rimColor: '#8cc8ff',
    rimIntensity: 0.75,
    rimPosition: [-18, 12, -16],
    fog: { color: '#df9d79', near: 48, far: 150 },
    exposure: 1.02,
  },
  night: {
    id: 'night',
    backgroundColor: '#121d33',
    keyColor: '#89b3f0',
    keyIntensity: 1.25,
    keyPosition: [-14, 22, 12],
    hemiSky: '#2f4570',
    hemiGround: '#1a1f2d',
    hemiIntensity: 0.75,
    rimColor: '#ffbc6b',
    rimIntensity: 0.85,
    rimPosition: [10, 8, -14],
    fog: { color: '#141f35', near: 28, far: 95 },
    exposure: 1.08,
  },
  'interior-warm': {
    id: 'interior-warm',
    backgroundColor: '#3d3028',
    keyColor: '#ffdfb3',
    keyIntensity: 2.0,
    keyPosition: [8, 10, 10],
    hemiSky: '#ffe7c7',
    hemiGround: '#6b5344',
    hemiIntensity: 1.15,
    rimColor: '#b5d2ff',
    rimIntensity: 0.55,
    rimPosition: [-8, 8, -10],
    fog: { color: '#3d3028', near: 36, far: 96 },
    exposure: 1.05,
  },
  horror: {
    id: 'horror',
    backgroundColor: '#10141c',
    keyColor: '#8fa3c4',
    keyIntensity: 1.0,
    keyPosition: [6, 12, 8],
    hemiSky: '#253042',
    hemiGround: '#14171f',
    hemiIntensity: 0.55,
    rimColor: '#c94c4c',
    rimIntensity: 0.7,
    rimPosition: [-8, 6, -12],
    fog: { color: '#10141c', near: 18, far: 62 },
    exposure: 1.0,
  },
  mystery: {
    id: 'mystery',
    backgroundColor: '#1e2c44',
    keyColor: '#c4d8f7',
    keyIntensity: 1.65,
    keyPosition: [8, 12, 10],
    hemiSky: '#5b76a3',
    hemiGround: '#2f3340',
    hemiIntensity: 0.95,
    rimColor: '#f5b864',
    rimIntensity: 0.9,
    rimPosition: [-8, 7, -12],
    fog: { color: '#1e2c44', near: 26, far: 86 },
    exposure: 1.08,
  },
  'school-interior': {
    id: 'school-interior',
    backgroundColor: '#cfd8e3',
    keyColor: '#f4f7ff',
    keyIntensity: 1.75,
    keyPosition: [6, 10, 10],
    hemiSky: '#e3ecff',
    hemiGround: '#8e8c84',
    hemiIntensity: 1.3,
    rimColor: '#c2d8f8',
    rimIntensity: 0.55,
    rimPosition: [-6, 8, -10],
    fog: { color: '#cfd8e3', near: 40, far: 120 },
    exposure: 1.02,
  },
  street: {
    id: 'street',
    backgroundColor: '#8eb8e5',
    keyColor: '#fff2d8',
    keyIntensity: 2.25,
    keyPosition: [16, 22, 18],
    hemiSky: '#cde2ff',
    hemiGround: '#6f6c66',
    hemiIntensity: 1.1,
    rimColor: '#ffd4a3',
    rimIntensity: 0.6,
    rimPosition: [-12, 12, -14],
    fog: { color: '#a5c5e6', near: 52, far: 150 },
    exposure: 1.04,
  },
  'dramatic-spotlight': {
    id: 'dramatic-spotlight',
    backgroundColor: '#1a1e28',
    keyColor: '#fff0d4',
    keyIntensity: 2.8,
    keyPosition: [2, 12, 4],
    hemiSky: '#43506b',
    hemiGround: '#1b1f29',
    hemiIntensity: 0.65,
    rimColor: '#89c0ff',
    rimIntensity: 0.9,
    rimPosition: [-6, 8, -8],
    fog: { color: '#1a1e28', near: 24, far: 75 },
    exposure: 1.06,
  },
  'soft-studio': {
    id: 'soft-studio',
    backgroundColor: '#dce3ec',
    keyColor: '#fffbf2',
    keyIntensity: 1.85,
    keyPosition: [8, 12, 12],
    hemiSky: '#eef3fa',
    hemiGround: '#9aa1ad',
    hemiIntensity: 1.25,
    rimColor: '#ffffff',
    rimIntensity: 0.6,
    rimPosition: [-10, 9, -8],
    fog: { color: '#dce3ec', near: 60, far: 160 },
    exposure: 1.0,
  },
};

export interface BuiltLightingRig {
  preset: LightingPresetDef;
  group: THREE.Group;
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  exposure: number;
}

export function resolveLightingPreset(config?: SceneLighting): LightingPresetDef {
  const key = (config?.preset ?? 'school-interior') as LightingPreset;
  const base = LIGHTING_PRESETS[key] ?? LIGHTING_PRESETS['school-interior'];
  return {
    ...base,
    keyColor: config?.keyColor ?? base.keyColor,
    keyIntensity: config?.keyIntensity ?? base.keyIntensity,
    keyPosition: config?.keyPosition ?? base.keyPosition,
    hemiSky: config?.hemiSky ?? base.hemiSky,
    hemiGround: config?.hemiGround ?? base.hemiGround,
    hemiIntensity: config?.hemiIntensity ?? base.hemiIntensity,
    rimColor: config?.rimColor ?? base.rimColor,
    rimIntensity: config?.rimIntensity ?? base.rimIntensity,
    fog: config?.fog ?? base.fog,
    exposure: config?.exposure ?? base.exposure,
  };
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
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.03;
  }
  group.add(keyLight);

  const rimLight = new THREE.DirectionalLight(preset.rimColor, preset.rimIntensity);
  rimLight.name = 'RimLight';
  rimLight.position.set(preset.rimPosition[0], preset.rimPosition[1], preset.rimPosition[2]);
  group.add(rimLight);

  scene.add(group);
  return { preset, group, keyLight, hemiLight, rimLight, exposure: preset.exposure };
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
