import { CharacterSchema } from '../../core/schemas.js';
import type { CharacterSpec, RigType } from '../../core/types.js';

/**
 * Reusable original character presets for consistent multi-scene casting.
 */

export const CHARACTER_PRESETS: Record<string, CharacterSpec> = {
  maya: CharacterSchema.parse({
    schemaVersion: '1.0.0',
    characterId: 'maya',
    displayName: 'Maya',
    role: 'protagonist',
    rig: 'R6',
    appearance: {
      skinColor: '#f1c27d',
      shirtColor: '#2d6cdf',
      pantsColor: '#232936',
      shoeColor: '#1f232b',
      hairStyle: 'bob-blocky',
      hairColor: '#2b1e16',
      accessories: [{ type: 'backpack', color: '#e08b3e', mount: 'torso-back' }],
      material: { roughness: 0.38, metalness: 0.04 },
    },
    expressions: { defaultFace: 'neutral' },
    voiceBinding: {
      speakerId: 'maya',
      delivery: 'curious, upbeat, natural US English teen tone',
      providerVoiceRef: 'RESOLVE_FROM_ENV_OR_IMPORT',
    },
    continuityLocked: true,
  }),

  devon: CharacterSchema.parse({
    schemaVersion: '1.0.0',
    characterId: 'devon',
    displayName: 'Devon',
    role: 'comic-relief',
    rig: 'R6',
    appearance: {
      skinColor: '#c68642',
      shirtColor: '#2ea062',
      pantsColor: '#2b303a',
      shoeColor: '#e8ecf2',
      hairStyle: 'short-spiky',
      hairColor: '#1b1c22',
      accessories: [
        { type: 'backpack', color: '#d9534f', mount: 'torso-back' },
        { type: 'cap', color: '#f0b429', mount: 'head' },
      ],
      material: { roughness: 0.38, metalness: 0.04 },
    },
    expressions: { defaultFace: 'smirk' },
    voiceBinding: {
      speakerId: 'devon',
      delivery: 'energetic, slightly defensive, dry comedic timing',
      providerVoiceRef: 'RESOLVE_FROM_ENV_OR_IMPORT',
    },
    continuityLocked: true,
  }),

  detective: CharacterSchema.parse({
    schemaVersion: '1.0.0',
    characterId: 'detective',
    displayName: 'Detective Vance',
    role: 'investigator',
    rig: 'R15',
    appearance: {
      skinColor: '#e0ac69',
      shirtColor: '#4b5563',
      pantsColor: '#1f2937',
      shoeColor: '#181b20',
      hairStyle: 'side-part',
      hairColor: '#3a322d',
      accessories: [
        { type: 'glasses', color: '#181b20', mount: 'head' },
        { type: 'badge', color: '#f5b82e', mount: 'torso-front' },
      ],
      material: { roughness: 0.36, metalness: 0.06 },
    },
    expressions: { defaultFace: 'neutral' },
    continuityLocked: true,
  }),

  teacher: CharacterSchema.parse({
    schemaVersion: '1.0.0',
    characterId: 'teacher',
    displayName: 'Mr. Brick',
    role: 'teacher',
    rig: 'R15',
    appearance: {
      skinColor: '#f5cfa0',
      shirtColor: '#8c5a3c',
      pantsColor: '#323846',
      shoeColor: '#22262e',
      hairStyle: 'side-part',
      hairColor: '#6e7681',
      accessories: [
        { type: 'glasses', color: '#2b2d34', mount: 'head' },
        { type: 'scarf', color: '#a83e3e', mount: 'torso-front' },
      ],
      material: { roughness: 0.4, metalness: 0.04 },
    },
    expressions: { defaultFace: 'deadpan' },
    continuityLocked: true,
  }),
};

export function createCharacterFromPreset(
  presetName: string,
  overrides?: { characterId?: string; displayName?: string; rig?: RigType }
): CharacterSpec {
  const base = CHARACTER_PRESETS[presetName] ?? CHARACTER_PRESETS.maya;
  return CharacterSchema.parse({
    ...base,
    characterId: overrides?.characterId ?? base.characterId,
    displayName: overrides?.displayName ?? base.displayName,
    rig: overrides?.rig ?? base.rig,
    appearance: { ...base.appearance, accessories: [...base.appearance.accessories] },
  });
}
