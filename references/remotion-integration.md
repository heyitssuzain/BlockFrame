# Remotion Integration

Remotion is the **primary renderer** in `roblox-cinematic-studio`. It mounts Three.js WebGL2 compositions deterministically, mixes audio tracks, renders React caption overlays, and drives FFmpeg encoding.

## Deterministic Frame Binding

```tsx
import React, { useMemo, useEffect } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { evaluateScene } from '../engine/evaluator';
import type { SceneData } from '../engine/types';

export const CinematicShot: React.FC<{ sceneData: SceneData }> = ({ sceneData }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const timeSec = frame / fps;

  const evalResult = useMemo(
    () => evaluateScene(sceneData, timeSec, frame, fps),
    [sceneData, timeSec, frame, fps]
  );

  return (
    <AbsoluteFill>
      <ThreeCanvas
        width={width}
        height={height}
        shadows="percentage"
        camera={{ fov: evalResult.camera.fov, near: 0.2, far: 400 }}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
      >
        {/* Deterministic procedural Three.js scene graph */}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
```

## Recommended Render Flags

```bash
# Preview (1080x1920)
npx remotion render src/index.ts MainShort renders/preview.mp4 \
  --width=1080 --height=1920 --fps=30 \
  --codec=h264 --crf=21 --pixel-format=yuv420p --concurrency=2

# Target final (1440x2560)
npx remotion render src/index.ts MainShort renders/final.mp4 \
  --width=1440 --height=2560 --fps=30 \
  --codec=h264 --crf=18 --pixel-format=yuv420p --concurrency=2
```

If running in a GPU-less Linux sandbox, append `--gl=angle` (or `swangle` depending on installed Remotion version) and verify frame 0 first with `npx remotion still`.
