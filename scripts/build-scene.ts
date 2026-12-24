import fs from 'node:fs';
import path from 'node:path';

/**
 * Deterministic scene-graph instruction builder.
 * Supports canonical R6 (6-part) and R15 (15-part) blocky rigs with
 * pivot hierarchy metadata and character appearance resolution.
 */

export interface BoxPartSpec {
  name: string;
  parent: string;
  size: [number, number, number];
  position: [number, number, number];
  pivot: [number, number, number];
  color: string;
  roughness: number;
  metalness: number;
}

export interface CharacterPalette {
  skinColor: string;
  shirtColor: string;
  pantsColor: string;
  shoeColor?: string;
}

export interface CompiledActorSpec {
  actorId: string;
  rig: 'R6' | 'R15';
  spawn: { position: [number, number, number]; rotationY: number };
  totalHeightStuds: number;
  parts: BoxPartSpec[];
}

export function buildR6Parts(palette: CharacterPalette): BoxPartSpec[] {
  const mat = { roughness: 0.38, metalness: 0.04 };
  return [
    { name: 'Torso', parent: 'HumanoidRootPart', size: [2.0, 2.0, 1.0], position: [0, 3.0, 0], pivot: [0, 3.0, 0], color: palette.shirtColor, ...mat },
    { name: 'Head', parent: 'Torso', size: [1.2, 1.2, 1.2], position: [0, 4.6, 0], pivot: [0, 4.0, 0], color: palette.skinColor, ...mat },
    { name: 'LeftArm', parent: 'Torso', size: [1.0, 2.0, 1.0], position: [-1.5, 3.0, 0], pivot: [-1.5, 3.8, 0], color: palette.skinColor, ...mat },
    { name: 'RightArm', parent: 'Torso', size: [1.0, 2.0, 1.0], position: [1.5, 3.0, 0], pivot: [1.5, 3.8, 0], color: palette.skinColor, ...mat },
    { name: 'LeftLeg', parent: 'Torso', size: [1.0, 2.0, 1.0], position: [-0.5, 1.0, 0], pivot: [-0.5, 2.0, 0], color: palette.pantsColor, ...mat },
    { name: 'RightLeg', parent: 'Torso', size: [1.0, 2.0, 1.0], position: [0.5, 1.0, 0], pivot: [0.5, 2.0, 0], color: palette.pantsColor, ...mat },
  ];
}

export function buildR15Parts(palette: CharacterPalette): BoxPartSpec[] {
  const mat = { roughness: 0.38, metalness: 0.04 };
  const shoe = palette.shoeColor ?? palette.pantsColor;
  return [
    { name: 'LowerTorso', parent: 'HumanoidRootPart', size: [2.0, 0.8, 1.0], position: [0, 2.4, 0], pivot: [0, 2.0, 0], color: palette.pantsColor, ...mat },
    { name: 'UpperTorso', parent: 'LowerTorso', size: [2.0, 1.2, 1.0], position: [0, 3.4, 0], pivot: [0, 2.8, 0], color: palette.shirtColor, ...mat },
    { name: 'Head', parent: 'UpperTorso', size: [1.2, 1.2, 1.2], position: [0, 4.6, 0], pivot: [0, 4.0, 0], color: palette.skinColor, ...mat },
    { name: 'LeftUpperArm', parent: 'UpperTorso', size: [1.0, 0.9, 1.0], position: [-1.5, 3.45, 0], pivot: [-1.5, 3.8, 0], color: palette.shirtColor, ...mat },
    { name: 'LeftLowerArm', parent: 'LeftUpperArm', size: [0.95, 0.75, 0.95], position: [-1.5, 2.625, 0], pivot: [-1.5, 3.0, 0], color: palette.skinColor, ...mat },
    { name: 'LeftHand', parent: 'LeftLowerArm', size: [0.9, 0.35, 0.9], position: [-1.5, 2.075, 0], pivot: [-1.5, 2.25, 0], color: palette.skinColor, ...mat },
    { name: 'RightUpperArm', parent: 'UpperTorso', size: [1.0, 0.9, 1.0], position: [1.5, 3.45, 0], pivot: [1.5, 3.8, 0], color: palette.shirtColor, ...mat },
    { name: 'RightLowerArm', parent: 'RightUpperArm', size: [0.95, 0.75, 0.95], position: [1.5, 2.625, 0], pivot: [1.5, 3.0, 0], color: palette.skinColor, ...mat },
    { name: 'RightHand', parent: 'RightLowerArm', size: [0.9, 0.35, 0.9], position: [1.5, 2.075, 0], pivot: [1.5, 2.25, 0], color: palette.skinColor, ...mat },
    { name: 'LeftUpperLeg', parent: 'LowerTorso', size: [1.0, 0.9, 1.0], position: [-0.5, 1.55, 0], pivot: [-0.5, 2.0, 0], color: palette.pantsColor, ...mat },
    { name: 'LeftLowerLeg', parent: 'LeftUpperLeg', size: [0.95, 0.75, 0.95], position: [-0.5, 0.725, 0], pivot: [-0.5, 1.1, 0], color: palette.pantsColor, ...mat },
    { name: 'LeftFoot', parent: 'LeftLowerLeg', size: [0.96, 0.35, 1.08], position: [-0.5, 0.175, -0.04], pivot: [-0.5, 0.35, 0], color: shoe, ...mat },
    { name: 'RightUpperLeg', parent: 'LowerTorso', size: [1.0, 0.9, 1.0], position: [0.5, 1.55, 0], pivot: [0.5, 2.0, 0], color: palette.pantsColor, ...mat },
    { name: 'RightLowerLeg', parent: 'RightUpperLeg', size: [0.95, 0.75, 0.95], position: [0.5, 0.725, 0], pivot: [0.5, 1.1, 0], color: palette.pantsColor, ...mat },
    { name: 'RightFoot', parent: 'RightLowerLeg', size: [0.96, 0.35, 1.08], position: [0.5, 0.175, -0.04], pivot: [0.5, 0.35, 0], color: shoe, ...mat },
  ];
}

function resolvePalette(
  sceneDir: string,
  characterRef?: string
): { palette: CharacterPalette; rig?: 'R6' | 'R15' } {
  const defaultPalette: CharacterPalette = {
    skinColor: '#f1c27d',
    shirtColor: '#2d6cdf',
    pantsColor: '#232936',
    shoeColor: '#1f232b',
  };
  if (!characterRef) return { palette: defaultPalette };

  // Search relative to sceneDir and its parent (project root)
  const candidates = [
    path.resolve(sceneDir, characterRef),
    path.resolve(sceneDir, '..', characterRef),
  ];
  for (const candidate of candidates) {
    const allowedBase = path.resolve(sceneDir, '..');
    if (!candidate.startsWith(allowedBase + path.sep) && candidate !== allowedBase) {
      continue;
    }
    if (fs.existsSync(candidate)) {
      const charData = JSON.parse(fs.readFileSync(candidate, 'utf8')) as {
        rig?: 'R6' | 'R15';
        appearance?: Partial<CharacterPalette>;
      };
      return {
        rig: charData.rig,
        palette: {
          skinColor: charData.appearance?.skinColor ?? defaultPalette.skinColor,
          shirtColor: charData.appearance?.shirtColor ?? defaultPalette.shirtColor,
          pantsColor: charData.appearance?.pantsColor ?? defaultPalette.pantsColor,
          shoeColor: charData.appearance?.shoeColor ?? defaultPalette.shoeColor,
        },
      };
    }
  }
  return { palette: defaultPalette };
}

export function compileScenePlan(sceneFilePath: string): {
  sceneId: string;
  fps: number;
  durationSec: number;
  totalFrames: number;
  actors: CompiledActorSpec[];
} {
  const absPath = path.resolve(sceneFilePath);
  const sceneDir = path.dirname(absPath);
  const raw = JSON.parse(fs.readFileSync(absPath, 'utf8')) as {
    sceneId: string;
    fps: number;
    durationSec: number;
    actors?: Array<{
      actorId: string;
      characterRef?: string;
      rig?: 'R6' | 'R15';
      spawn: { position: [number, number, number]; rotationY: number };
    }>;
  };

  const fps = raw.fps || 30;
  const durationSec = raw.durationSec;
  const totalFrames = Math.ceil(durationSec * fps);

  const actors: CompiledActorSpec[] = (raw.actors ?? []).map((actor) => {
    const resolved = resolvePalette(sceneDir, actor.characterRef);
    const rig: 'R6' | 'R15' = actor.rig ?? resolved.rig ?? 'R6';
    const parts = rig === 'R15' ? buildR15Parts(resolved.palette) : buildR6Parts(resolved.palette);
    return {
      actorId: actor.actorId,
      rig,
      spawn: actor.spawn,
      totalHeightStuds: 5.2,
      parts,
    };
  });

  return { sceneId: raw.sceneId, fps, durationSec, totalFrames, actors };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (isMain && process.argv[2]) {
  const plan = compileScenePlan(process.argv[2]);
  console.log(JSON.stringify(plan, null, 2));
}
