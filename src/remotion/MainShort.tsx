import React, { useEffect, useMemo, useRef } from 'react';
import { AbsoluteFill, Audio, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import * as THREE from 'three';
import type { CharacterSpec, SceneSpec, SubtitleCue } from '../core/types.js';
import { buildSceneContext, evaluateSceneFrame } from '../engine/scene/sceneEngine.js';

/**
 * Optional Remotion composition bridge (requires peer deps: remotion, react, react-dom).
 * Drives the exact same deterministic Three.js BLOCKFRAME engine from useCurrentFrame().
 */

export interface MainShortProps {
  scenes: SceneSpec[];
  characters: Record<string, CharacterSpec>;
  subtitles?: SubtitleCue[];
  audioSrc?: string;
}

const SceneCanvas: React.FC<{
  sceneData: SceneSpec;
  characters: Map<string, CharacterSpec>;
}> = ({ sceneData, characters }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const renderer = useMemo(() => {
    const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
    return r;
  }, []);

  const ctx = useMemo(
    () => buildSceneContext(sceneData, characters, { aspect: width / height, quality: 'preview' }),
    [sceneData, characters, width, height]
  );

  useEffect(() => {
    renderer.setSize(width, height, false);
    if (canvasRef.current && canvasRef.current !== renderer.domElement) {
      canvasRef.current.replaceWith(renderer.domElement);
      canvasRef.current = renderer.domElement;
    }
    renderer.toneMappingExposure = ctx.lighting.exposure;
    evaluateSceneFrame(ctx, frame, fps);
    renderer.render(ctx.scene, ctx.camera);
  }, [ctx, frame, fps, width, height, renderer]);

  useEffect(() => {
    return () => {
      ctx.dispose();
      renderer.dispose();
    };
  }, [ctx, renderer]);

  return <canvas ref={canvasRef} width={width} height={height} style={{ width: '100%', height: '100%' }} />;
};

export const MainShort: React.FC<MainShortProps> = ({ scenes, characters, subtitles = [], audioSrc }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const charMap = useMemo(() => new Map(Object.entries(characters)), [characters]);
  const t = frame / fps;
  const activeCue = subtitles.find((c) => t >= c.startSec && t <= c.endSec);

  let cursor = 0;
  return (
    <AbsoluteFill style={{ backgroundColor: '#121822' }}>
      {scenes.map((scene) => {
        const durFrames = Math.max(1, Math.round(scene.durationSec * fps));
        const from = cursor;
        cursor += durFrames;
        return (
          <Sequence key={scene.sceneId} from={from} durationInFrames={durFrames}>
            <SceneCanvas sceneData={scene} characters={charMap} />
          </Sequence>
        );
      })}
      {activeCue ? (
        <div
          style={{
            position: 'absolute',
            left: '10%',
            right: '10%',
            bottom: '20%',
            textAlign: 'center',
            color: '#f7f9fc',
            fontSize: 42,
            fontWeight: 700,
            textShadow: '0 2px 8px rgba(0,0,0,0.9)',
          }}
        >
          {activeCue.text}
        </div>
      ) : null}
      {audioSrc ? <Audio src={audioSrc} /> : null}
    </AbsoluteFill>
  );
};
