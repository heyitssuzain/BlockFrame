import * as THREE from 'three';
import type { CharacterSpec, QualityTier, SceneSpec } from '../core/types.js';
import { buildSceneContext, evaluateSceneFrame, type BuiltSceneContext } from '../engine/scene/sceneEngine.js';

/**
 * Browser-bundled Three.js WebGL2 deterministic renderer driven by headless Chrome CDP.
 */

interface RenderPayload {
  width: number;
  height: number;
  fps: number;
  quality: QualityTier;
  scenes: SceneSpec[];
  characters: Record<string, CharacterSpec>;
}

declare global {
  interface Window {
    __BF_READY?: boolean;
    __BF_ERROR?: string;
    __BF_RENDER_FRAME?: (sceneIdx: number, localFrame: number, subtitle: string, speaker: string) => boolean;
  }
}

async function init(): Promise<void> {
  const res = await fetch('/payload.json');
  const payload = (await res.json()) as RenderPayload;
  const canvas = document.getElementById('stage') as HTMLCanvasElement;
  const subLayer = document.getElementById('subtitle-layer') as HTMLElement;
  const subText = document.getElementById('subtitle-text') as HTMLElement;
  const speakerTag = document.getElementById('speaker-tag') as HTMLElement;
  const fadeOverlay = document.getElementById('fade-overlay') as HTMLElement;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: payload.quality !== 'draft',
    preserveDrawingBuffer: true,
    powerPreference: 'default',
  });
  renderer.setSize(payload.width, payload.height, false);
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = payload.quality !== 'draft';
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const charMap = new Map<string, CharacterSpec>(Object.entries(payload.characters));
  let activeSceneIdx = -1;
  let activeCtx: BuiltSceneContext | null = null;

  const ensureScene = (idx: number): BuiltSceneContext => {
    const safeIdx = Math.max(0, Math.min(payload.scenes.length - 1, idx));
    if (safeIdx !== activeSceneIdx || !activeCtx) {
      activeCtx?.dispose();
      activeCtx = buildSceneContext(payload.scenes[safeIdx], charMap, {
        aspect: payload.width / payload.height,
        quality: payload.quality,
      });
      renderer.toneMappingExposure = activeCtx.lighting.exposure;
      activeSceneIdx = safeIdx;
    }
    return activeCtx;
  };

  window.__BF_RENDER_FRAME = (sceneIdx: number, localFrame: number, subtitle: string, speaker: string): boolean => {
    const ctx = ensureScene(sceneIdx);
    const camState = evaluateSceneFrame(ctx, localFrame, payload.fps);
    renderer.render(ctx.scene, ctx.camera);

    if (subtitle) {
      subLayer.style.display = 'block';
      subText.textContent = subtitle;
      speakerTag.textContent = speaker || '';
      speakerTag.style.display = speaker ? 'block' : 'none';
    } else {
      subLayer.style.display = 'none';
    }
    fadeOverlay.style.opacity = String(camState.fadeAlpha ?? 0);
    return true;
  };

  // Pre-build scene 0 and render warm-up frame 0
  ensureScene(0);
  window.__BF_RENDER_FRAME(0, 0, '', '');
  window.__BF_READY = true;
}

init().catch((err) => {
  window.__BF_ERROR = err instanceof Error ? err.message : String(err);
  console.error('[BLOCKFRAME BrowserRenderer]', err);
});
