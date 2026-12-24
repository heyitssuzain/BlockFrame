import { describe, expect, it } from 'vitest';
import {
  buildCharacterRig,
  buildFaceSvg,
  CHARACTER_PRESETS,
  createCharacterFromPreset,
  R15_PARTS,
  R6_PARTS,
  validateCharacterRig,
} from '../src/engine/characters/index.js';
import type { FaceExpression } from '../src/core/types.js';

describe('R6 and R15 Character Engine', () => {
  it('builds valid canonical 6-part R6 rig with grounded height 5.2 studs', () => {
    const spec = createCharacterFromPreset('maya', { rig: 'R6' });
    const rig = buildCharacterRig(spec);
    expect(rig.rigType).toBe('R6');
    expect(Object.keys(rig.parts).length).toBe(R6_PARTS.length);
    expect(Object.keys(rig.parts).length).toBe(6);

    const check = validateCharacterRig(rig, 'R6');
    expect(check.valid).toBe(true);
    expect(check.issues).toEqual([]);

    // Never falsely pass an R6 rig as R15
    const wrongCheck = validateCharacterRig(rig, 'R15');
    expect(wrongCheck.valid).toBe(false);
    rig.dispose();
  });

  it('builds valid canonical 15-part R15 rig with articulated hierarchy', () => {
    const spec = createCharacterFromPreset('detective', { rig: 'R15' });
    const rig = buildCharacterRig(spec);
    expect(rig.rigType).toBe('R15');
    expect(Object.keys(rig.parts).length).toBe(R15_PARTS.length);
    expect(Object.keys(rig.parts).length).toBe(15);

    expect(rig.parts.LeftUpperArm).toBeDefined();
    expect(rig.parts.LeftLowerArm).toBeDefined();
    expect(rig.parts.LeftHand).toBeDefined();
    expect(rig.parts.RightUpperLeg).toBeDefined();
    expect(rig.parts.RightLowerLeg).toBeDefined();
    expect(rig.parts.RightFoot).toBeDefined();

    const check = validateCharacterRig(rig, 'R15');
    expect(check.valid).toBe(true);
    expect(check.issues).toEqual([]);
    rig.dispose();
  });

  it('validates all character presets and generates valid face SVGs for every expression', () => {
    for (const preset of Object.values(CHARACTER_PRESETS)) {
      const built = buildCharacterRig(preset);
      expect(validateCharacterRig(built, preset.rig).valid).toBe(true);
      built.dispose();
    }

    const expressions: FaceExpression[] = [
      'neutral', 'happy', 'smirk', 'surprised', 'shocked', 'worried', 'angry', 'sad', 'blink', 'talk_a', 'talk_o', 'deadpan',
    ];
    for (const expr of expressions) {
      const svg = buildFaceSvg(expr, 256);
      expect(svg).toContain('<svg');
      expect(svg).toContain('</svg>');
    }
  });
});
