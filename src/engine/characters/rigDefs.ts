import type { RigType, Vec3 } from '../../core/types.js';

/**
 * Canonical skeleton definitions for authentic blocky R6 (6 body parts)
 * and articulated R15 (15 body parts) character rigs.
 * World unit: 1 unit = 1 stud. Feet rest exactly at Y = 0; total height = 5.2 studs.
 */

export interface PartDefinition {
  name: string;
  parent: string;
  size: Vec3;
  /** Center offset relative to parent pivot when built in neutral T/A standing pose */
  localCenter: Vec3;
  /** Joint pivot position relative to HumanoidRootPart origin (0, 0, 0) */
  pivotWorld: Vec3;
  isCylinder?: boolean;
  colorSlot: 'skin' | 'shirt' | 'pants' | 'shoe';
}

export interface JointLimitDeg {
  x: [number, number];
  y: [number, number];
  z: [number, number];
}

export const R6_PARTS: readonly PartDefinition[] = [
  { name: 'Torso', parent: 'HumanoidRootPart', size: [2.0, 2.0, 1.0], localCenter: [0, 3.0, 0], pivotWorld: [0, 3.0, 0], colorSlot: 'shirt' },
  { name: 'Head', parent: 'Torso', size: [1.2, 1.2, 1.2], localCenter: [0, 0.6, 0], pivotWorld: [0, 4.0, 0], isCylinder: true, colorSlot: 'skin' },
  { name: 'LeftArm', parent: 'Torso', size: [1.0, 2.0, 1.0], localCenter: [0, -0.8, 0], pivotWorld: [-1.5, 3.8, 0], colorSlot: 'skin' },
  { name: 'RightArm', parent: 'Torso', size: [1.0, 2.0, 1.0], localCenter: [0, -0.8, 0], pivotWorld: [1.5, 3.8, 0], colorSlot: 'skin' },
  { name: 'LeftLeg', parent: 'Torso', size: [1.0, 2.0, 1.0], localCenter: [0, -1.0, 0], pivotWorld: [-0.5, 2.0, 0], colorSlot: 'pants' },
  { name: 'RightLeg', parent: 'Torso', size: [1.0, 2.0, 1.0], localCenter: [0, -1.0, 0], pivotWorld: [0.5, 2.0, 0], colorSlot: 'pants' },
] as const;

export const R15_PARTS: readonly PartDefinition[] = [
  { name: 'LowerTorso', parent: 'HumanoidRootPart', size: [2.0, 0.8, 1.0], localCenter: [0, 0.4, 0], pivotWorld: [0, 2.0, 0], colorSlot: 'pants' },
  { name: 'UpperTorso', parent: 'LowerTorso', size: [2.0, 1.2, 1.0], localCenter: [0, 0.6, 0], pivotWorld: [0, 2.8, 0], colorSlot: 'shirt' },
  { name: 'Head', parent: 'UpperTorso', size: [1.2, 1.2, 1.2], localCenter: [0, 0.6, 0], pivotWorld: [0, 4.0, 0], isCylinder: true, colorSlot: 'skin' },
  { name: 'LeftUpperArm', parent: 'UpperTorso', size: [1.0, 0.9, 1.0], localCenter: [0, -0.35, 0], pivotWorld: [-1.5, 3.8, 0], colorSlot: 'shirt' },
  { name: 'LeftLowerArm', parent: 'LeftUpperArm', size: [0.95, 0.75, 0.95], localCenter: [0, -0.375, 0], pivotWorld: [-1.5, 3.0, 0], colorSlot: 'skin' },
  { name: 'LeftHand', parent: 'LeftLowerArm', size: [0.9, 0.35, 0.9], localCenter: [0, -0.175, 0], pivotWorld: [-1.5, 2.25, 0], colorSlot: 'skin' },
  { name: 'RightUpperArm', parent: 'UpperTorso', size: [1.0, 0.9, 1.0], localCenter: [0, -0.35, 0], pivotWorld: [1.5, 3.8, 0], colorSlot: 'shirt' },
  { name: 'RightLowerArm', parent: 'RightUpperArm', size: [0.95, 0.75, 0.95], localCenter: [0, -0.375, 0], pivotWorld: [1.5, 3.0, 0], colorSlot: 'skin' },
  { name: 'RightHand', parent: 'RightLowerArm', size: [0.9, 0.35, 0.9], localCenter: [0, -0.175, 0], pivotWorld: [1.5, 2.25, 0], colorSlot: 'skin' },
  { name: 'LeftUpperLeg', parent: 'LowerTorso', size: [1.0, 0.9, 1.0], localCenter: [0, -0.45, 0], pivotWorld: [-0.5, 2.0, 0], colorSlot: 'pants' },
  { name: 'LeftLowerLeg', parent: 'LeftUpperLeg', size: [0.95, 0.75, 0.95], localCenter: [0, -0.375, 0], pivotWorld: [-0.5, 1.1, 0], colorSlot: 'pants' },
  { name: 'LeftFoot', parent: 'LeftLowerLeg', size: [0.96, 0.35, 1.08], localCenter: [0, -0.175, -0.04], pivotWorld: [-0.5, 0.35, 0], colorSlot: 'shoe' },
  { name: 'RightUpperLeg', parent: 'LowerTorso', size: [1.0, 0.9, 1.0], localCenter: [0, -0.45, 0], pivotWorld: [0.5, 2.0, 0], colorSlot: 'pants' },
  { name: 'RightLowerLeg', parent: 'RightUpperLeg', size: [0.95, 0.75, 0.95], localCenter: [0, -0.375, 0], pivotWorld: [0.5, 1.1, 0], colorSlot: 'pants' },
  { name: 'RightFoot', parent: 'RightLowerLeg', size: [0.96, 0.35, 1.08], localCenter: [0, -0.175, -0.04], pivotWorld: [0.5, 0.35, 0], colorSlot: 'shoe' },
] as const;

export const R15_JOINT_LIMITS: Record<string, JointLimitDeg> = {
  waist: { x: [-35, 45], y: [-45, 45], z: [-20, 20] },
  neck: { x: [-35, 40], y: [-70, 70], z: [-22, 22] },
  leftShoulder: { x: [-170, 60], y: [-40, 40], z: [-140, 15] },
  rightShoulder: { x: [-170, 60], y: [-40, 40], z: [-15, 140] },
  leftElbow: { x: [-135, 0], y: [0, 0], z: [0, 0] },
  rightElbow: { x: [-135, 0], y: [0, 0], z: [0, 0] },
  leftHip: { x: [-110, 45], y: [-25, 25], z: [-35, 35] },
  rightHip: { x: [-110, 45], y: [-25, 25], z: [-35, 35] },
  leftKnee: { x: [0, 135], y: [0, 0], z: [0, 0] },
  rightKnee: { x: [0, 135], y: [0, 0], z: [0, 0] },
  leftAnkle: { x: [-45, 40], y: [-15, 15], z: [-15, 15] },
  rightAnkle: { x: [-45, 40], y: [-15, 15], z: [-15, 15] },
};

export function getPartsForRig(rig: RigType): readonly PartDefinition[] {
  return rig === 'R15' ? R15_PARTS : R6_PARTS;
}

export function clampDeg(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
