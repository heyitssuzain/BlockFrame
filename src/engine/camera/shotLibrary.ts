import * as THREE from 'three';
import type {
  CameraAngle,
  CameraEasing,
  CameraMovementType,
  CameraShot,
  CameraShotSize,
  CompositionRule,
  LightingMood,
  TransitionType,
  Vec3,
} from '../../core/types.js';
import {
  CAMERA_PRESETS,
  computeCompositionTargetOffset,
  generateCameraMotionKeyframes,
} from './cameraEngine.js';

/**
 * Executable Shot Library for BLOCKFRAME Cinematic Director.
 * Every preset is both metadata (purpose, lighting, blocking, constraints)
 * AND an executable builder producing a real, validated CameraShot.
 */

export type ShotCategory =
  | 'establishing'
  | 'introduction'
  | 'dialogue'
  | 'reaction'
  | 'suspense'
  | 'discovery'
  | 'mystery'
  | 'comedy'
  | 'emotional'
  | 'action'
  | 'reveal'
  | 'ending';

export interface ShotBuildInput {
  id: string;
  startSec: number;
  endSec: number;
  subjectPos: Vec3;
  partnerPos?: Vec3;
  propPos?: Vec3;
  facingYawDeg?: number;
  roomBounds?: { minX: number; maxX: number; minZ: number; maxZ: number; maxY: number };
  aspect?: number;
  axisSide?: 1 | -1;
  transitionOut?: TransitionType;
  subjectIds?: string[];
  dominantSubjectId?: string;
  revealPropId?: string;
}

export interface ShotLibraryPreset {
  id: string;
  name: string;
  category: ShotCategory;
  purpose: string;
  shotSize: CameraShotSize;
  angle: CameraAngle;
  composition: CompositionRule;
  movement: CameraMovementType;
  fov: number;
  easing: CameraEasing;
  suggestedDurationSec: [number, number];
  compatibleTransitions: TransitionType[];
  lightingMoodHint: LightingMood;
  blockingHint: string;
  constraints: string[];
  buildShot(input: ShotBuildInput): CameraShot;
}

function clampToRoom(pos: Vec3, bounds?: ShotBuildInput['roomBounds']): Vec3 {
  if (!bounds) return pos;
  const margin = 0.85;
  return [
    Number(Math.max(bounds.minX + margin, Math.min(bounds.maxX - margin, pos[0])).toFixed(3)),
    Number(Math.max(0.45, Math.min(bounds.maxY - 0.8, pos[1])).toFixed(3)),
    Number(Math.max(bounds.minZ + margin, Math.min(bounds.maxZ - margin, pos[2])).toFixed(3)),
  ];
}

function makePreset(cfg: {
  id: string;
  name: string;
  category: ShotCategory;
  purpose: string;
  shotSize: CameraShotSize;
  angle: CameraAngle;
  composition: CompositionRule;
  movement: CameraMovementType;
  fov?: number;
  distance?: number;
  camHeight?: number;
  targetHeight?: number;
  azimuthDeg?: number;
  rollDeg?: number;
  easing?: CameraEasing;
  motionAmount?: number;
  arcDeg?: number;
  shake?: number;
  handheld?: boolean;
  useProp?: boolean;
  useMidpoint?: boolean;
  ots?: boolean;
  suggestedDurationSec: [number, number];
  compatibleTransitions: TransitionType[];
  lightingMoodHint: LightingMood;
  blockingHint: string;
  constraints: string[];
}): ShotLibraryPreset {
  const base = CAMERA_PRESETS[cfg.shotSize] ?? CAMERA_PRESETS.medium;
  const fov = cfg.fov ?? base.fov;
  const distance = cfg.distance ?? base.distanceStuds;
  const camHeight = cfg.camHeight ?? base.cameraY;
  const targetHeight = cfg.targetHeight ?? base.targetY;
  const easing = cfg.easing ?? base.easing;

  return {
    id: cfg.id,
    name: cfg.name,
    category: cfg.category,
    purpose: cfg.purpose,
    shotSize: cfg.shotSize,
    angle: cfg.angle,
    composition: cfg.composition,
    movement: cfg.movement,
    fov,
    easing,
    suggestedDurationSec: cfg.suggestedDurationSec,
    compatibleTransitions: cfg.compatibleTransitions,
    lightingMoodHint: cfg.lightingMoodHint,
    blockingHint: cfg.blockingHint,
    constraints: cfg.constraints,
    buildShot(input: ShotBuildInput): CameraShot {
      const aspect = input.aspect ?? 9 / 16;
      const side = input.axisSide ?? 1;
      let focus: Vec3;
      let basePos: Vec3;

      if (cfg.ots && input.partnerPos) {
        // Place camera just behind and slightly outside partner's shoulder looking toward subjectPos
        const vx = input.subjectPos[0] - input.partnerPos[0];
        const vz = input.subjectPos[2] - input.partnerPos[2];
        const len = Math.max(0.5, Math.hypot(vx, vz));
        const nx = vx / len;
        const nz = vz / len;
        const rightX = -nz * side;
        const rightZ = nx * side;
        basePos = [
          input.partnerPos[0] - nx * 2.8 + rightX * 1.35,
          camHeight,
          input.partnerPos[2] - nz * 2.8 + rightZ * 1.35,
        ];
        focus = [input.subjectPos[0], targetHeight, input.subjectPos[2]];
      } else {
        const anchor: Vec3 =
          cfg.useProp && input.propPos
            ? input.propPos
            : cfg.useMidpoint && input.partnerPos
              ? [
                  (input.subjectPos[0] + input.partnerPos[0]) * 0.5,
                  (input.subjectPos[1] + input.partnerPos[1]) * 0.5,
                  (input.subjectPos[2] + input.partnerPos[2]) * 0.5,
                ]
              : input.subjectPos;

        const az = THREE.MathUtils.degToRad((cfg.azimuthDeg ?? 22) * side);
        basePos = [
          anchor[0] + Math.sin(az) * distance,
          anchor[1] + camHeight,
          anchor[2] + Math.cos(az) * distance,
        ];

        const compOff = computeCompositionTargetOffset(cfg.composition, distance, fov, aspect);
        const dirX = Math.sin(az);
        const dirZ = Math.cos(az);
        const rightX = dirZ;
        const rightZ = -dirX;
        focus = [
          anchor[0] + rightX * compOff.rightOffset,
          anchor[1] + targetHeight + compOff.upOffset,
          anchor[2] + rightZ * compOff.rightOffset,
        ];
      }

      basePos = clampToRoom(basePos, input.roomBounds);

      const motion = generateCameraMotionKeyframes({
        movement: cfg.movement,
        startSec: input.startSec,
        endSec: input.endSec,
        basePos,
        baseTarget: focus,
        amount: cfg.motionAmount ?? 1.4,
        arcDeg: cfg.arcDeg,
        rollDeg: cfg.rollDeg,
      });

      // Keep every generated keyframe inside room bounds
      const posKfs = motion.positionKeyframes.map((kf) => ({
        t: kf.t,
        value: clampToRoom(kf.value, input.roomBounds),
      }));

      return {
        id: input.id,
        startSec: input.startSec,
        endSec: input.endSec,
        type: cfg.shotSize,
        shotSize: cfg.shotSize,
        angle: cfg.angle,
        composition: cfg.composition,
        movement: cfg.movement,
        projection: 'perspective',
        fov,
        fovKeyframes: motion.fovKeyframes,
        rollDeg: cfg.rollDeg ?? 0,
        rollKeyframes: motion.rollKeyframes,
        easing,
        positionKeyframes: posKfs,
        targetKeyframes: motion.targetKeyframes,
        shakeIntensity: cfg.shake ?? 0,
        handheldMode: cfg.handheld ?? false,
        transitionOut: input.transitionOut ?? cfg.compatibleTransitions[0] ?? 'hard-cut',
        purpose: cfg.purpose,
        presetId: cfg.id,
        subjectIds: input.subjectIds,
        dominantSubjectId: input.dominantSubjectId,
        revealPropId: input.revealPropId,
      };
    },
  };
}

export const SHOT_LIBRARY: Record<string, ShotLibraryPreset> = {
  // Establishing
  est_corridor_depth: makePreset({
    id: 'est_corridor_depth',
    name: 'Corridor Depth Establishing',
    category: 'establishing',
    purpose: 'Establish spatial depth, leading lines, and hero location immediately.',
    shotSize: 'establishing-wide',
    angle: 'three-quarter',
    composition: 'leading-lines',
    movement: 'dolly-in',
    fov: 50,
    distance: 14.5,
    camHeight: 4.5,
    targetHeight: 2.9,
    azimuthDeg: 14,
    motionAmount: 2.6,
    useMidpoint: true,
    suggestedDurationSec: [2.5, 4.5],
    compatibleTransitions: ['hard-cut', 'cut-on-action', 'match-cut'],
    lightingMoodHint: 'mysterious',
    blockingHint: 'Stage actors staggered in depth with clear floor sightlines.',
    constraints: ['Respect removable camera wall', 'Keep headroom >= 12%'],
  }),
  est_high_overview: makePreset({
    id: 'est_high_overview',
    name: 'Elevated Spatial Overview',
    category: 'establishing',
    purpose: 'Reveal environment layout, props, and character spacing in one glance.',
    shotSize: 'extreme-wide',
    angle: 'high-angle',
    composition: 'layered',
    movement: 'crane-down',
    fov: 52,
    distance: 17.5,
    camHeight: 8.6,
    targetHeight: 2.4,
    azimuthDeg: 22,
    motionAmount: 1.8,
    useMidpoint: true,
    suggestedDurationSec: [2.2, 4.0],
    compatibleTransitions: ['hard-cut', 'cross-dissolve'],
    lightingMoodHint: 'warm-welcoming',
    blockingHint: 'Separate characters by at least 2.5 studs horizontally.',
    constraints: ['Ceiling must be removable or high enough for camera'],
  }),
  est_foreground_frame: makePreset({
    id: 'est_foreground_frame',
    name: 'Foreground-Framed Establishing',
    category: 'establishing',
    purpose: 'Use architectural edges (locker corner, doorway, tree) for immediate cinematic depth.',
    shotSize: 'medium-wide',
    angle: 'three-quarter',
    composition: 'foreground-frame',
    movement: 'track-right',
    fov: 46,
    distance: 11.2,
    camHeight: 3.9,
    targetHeight: 3.0,
    azimuthDeg: 28,
    motionAmount: 1.2,
    useMidpoint: true,
    suggestedDurationSec: [2.4, 4.2],
    compatibleTransitions: ['hard-cut', 'match-cut'],
    lightingMoodHint: 'suspenseful',
    blockingHint: 'Leave clear corridor gap between foreground prop and hero.',
    constraints: ['Foreground object must not cover hero eyes'],
  }),

  // Introduction
  intro_hero_three_quarter: makePreset({
    id: 'intro_hero_three_quarter',
    name: 'Hero Three-Quarter Intro',
    category: 'introduction',
    purpose: 'Introduce protagonist silhouette, costume, and attitude cleanly.',
    shotSize: 'full-body',
    angle: 'three-quarter',
    composition: 'rule-of-thirds-left',
    movement: 'dolly-in',
    fov: 45,
    distance: 11.5,
    camHeight: 3.3,
    targetHeight: 2.7,
    azimuthDeg: 26,
    motionAmount: 1.5,
    suggestedDurationSec: [2.0, 3.5],
    compatibleTransitions: ['cut-on-action', 'hard-cut'],
    lightingMoodHint: 'playful',
    blockingHint: 'Hero faces slightly toward negative-space third.',
    constraints: ['Keep full feet visible above caption safe band'],
  }),
  intro_low_power: makePreset({
    id: 'intro_low_power',
    name: 'Low-Angle Entrance',
    category: 'introduction',
    purpose: 'Give an arriving character confident, ominous, or comedic stature.',
    shotSize: 'medium-wide',
    angle: 'low-angle',
    composition: 'center',
    movement: 'pedestal-up',
    fov: 46,
    distance: 8.6,
    camHeight: 1.7,
    targetHeight: 3.4,
    azimuthDeg: 18,
    motionAmount: 0.8,
    suggestedDurationSec: [1.8, 3.2],
    compatibleTransitions: ['hard-cut', 'reaction-cut'],
    lightingMoodHint: 'dramatic',
    blockingHint: 'Strong rim light on shoulders and hat/hair.',
    constraints: ['Avoid cropping top of head against upper border'],
  }),

  // Dialogue
  dlg_two_shot_balanced: makePreset({
    id: 'dlg_two_shot_balanced',
    name: 'Balanced Dialogue Two-Shot',
    category: 'dialogue',
    purpose: 'Show both conversation partners and body language while preserving the 180° line.',
    shotSize: 'two-shot',
    angle: 'eye-level',
    composition: 'balanced',
    movement: 'static',
    fov: 46,
    distance: 9.8,
    camHeight: 3.9,
    targetHeight: 3.3,
    azimuthDeg: 6,
    useMidpoint: true,
    suggestedDurationSec: [2.2, 4.0],
    compatibleTransitions: ['hard-cut', 'reaction-cut', 'j-cut'],
    lightingMoodHint: 'warm-welcoming',
    blockingHint: 'Partners stand 2.6–3.4 studs apart angled 25° toward each other.',
    constraints: ['Both faces unobstructed inside 9:16 horizontal FOV'],
  }),
  dlg_ots_right: makePreset({
    id: 'dlg_ots_right',
    name: 'Over-The-Shoulder (Right)',
    category: 'dialogue',
    purpose: 'Anchor viewer with foreground listener while focusing on speaker face.',
    shotSize: 'over-the-shoulder',
    angle: 'three-quarter',
    composition: 'foreground-frame',
    movement: 'ots-drift',
    fov: 40,
    distance: 6.4,
    camHeight: 4.2,
    targetHeight: 4.1,
    ots: true,
    motionAmount: 0.6,
    suggestedDurationSec: [2.0, 3.8],
    compatibleTransitions: ['reaction-cut', 'hard-cut', 'l-cut'],
    lightingMoodHint: 'mysterious',
    blockingHint: 'Foreground shoulder occupies <= 22% of frame edge.',
    constraints: ['Preserve 180° axis side across shot/reverse-shot'],
  }),
  dlg_medium_speaker: makePreset({
    id: 'dlg_medium_speaker',
    name: 'Medium Single (Looking Room)',
    category: 'dialogue',
    purpose: 'Clean waist-up speaker framing with natural look room toward dialogue partner.',
    shotSize: 'medium',
    angle: 'three-quarter',
    composition: 'rule-of-thirds-left',
    movement: 'dolly-in',
    fov: 41,
    distance: 7.4,
    camHeight: 4.0,
    targetHeight: 3.6,
    azimuthDeg: 28,
    motionAmount: 0.85,
    suggestedDurationSec: [1.8, 3.4],
    compatibleTransitions: ['reaction-cut', 'l-cut', 'hard-cut'],
    lightingMoodHint: 'warm-welcoming',
    blockingHint: 'Speaker looks into open space on right/left third.',
    constraints: ['Eyes sit between 30% and 48% from top edge'],
  }),

  // Reaction
  rxn_static_deadpan: makePreset({
    id: 'rxn_static_deadpan',
    name: 'Static Deadpan Reaction',
    category: 'reaction',
    purpose: 'Zero-motion hold letting a subtle facial expression deliver the punchline or tension.',
    shotSize: 'close-up',
    angle: 'eye-level',
    composition: 'center',
    movement: 'static',
    fov: 34,
    distance: 5.0,
    camHeight: 4.4,
    targetHeight: 4.35,
    azimuthDeg: 10,
    suggestedDurationSec: [1.2, 2.8],
    compatibleTransitions: ['hard-cut', 'cut-on-action'],
    lightingMoodHint: 'comedic',
    blockingHint: 'Use deadpan or worried face decal; minimal arm swing.',
    constraints: ['Keep head cleanly inside top 14–28% headroom band'],
  }),
  rxn_shock_push: makePreset({
    id: 'rxn_shock_push',
    name: 'Shock Reaction Push-In',
    category: 'reaction',
    purpose: 'Fast ease-out push emphasizing sudden realization or twist.',
    shotSize: 'close-up',
    angle: 'three-quarter',
    composition: 'subject-isolation',
    movement: 'push-in-reveal',
    fov: 36,
    distance: 5.6,
    camHeight: 4.35,
    targetHeight: 4.4,
    azimuthDeg: 16,
    easing: 'easeOutExpo',
    motionAmount: 1.4,
    shake: 0.14,
    suggestedDurationSec: [1.2, 2.6],
    compatibleTransitions: ['hard-cut', 'whip-pan'],
    lightingMoodHint: 'dramatic',
    blockingHint: 'Pair with surprised/shocked face and recoil animation.',
    constraints: ['Decay camera shake smoothly'],
  }),

  // Suspense
  sus_slow_creep: makePreset({
    id: 'sus_slow_creep',
    name: 'Suspense Slow Creep (Subtle Dutch)',
    category: 'suspense',
    purpose: 'Build quiet unease via restrained low dolly-in and gentle Dutch tilt.',
    shotSize: 'medium-close-up',
    angle: 'dutch',
    composition: 'negative-space',
    movement: 'dolly-in',
    fov: 38,
    distance: 6.8,
    camHeight: 3.4,
    targetHeight: 3.9,
    azimuthDeg: 24,
    rollDeg: 4.5,
    easing: 'smoothDamp',
    motionAmount: 1.6,
    suggestedDurationSec: [2.2, 4.0],
    compatibleTransitions: ['hard-cut', 'j-cut'],
    lightingMoodHint: 'suspenseful',
    blockingHint: 'Backlight/rim-light edges for mystery contrast.',
    constraints: ['Never use Dutch tilt on consecutive normal shots'],
  }),
  sus_corridor_linger: makePreset({
    id: 'sus_corridor_linger',
    name: 'Negative-Space Corridor Linger',
    category: 'suspense',
    purpose: 'Hold stillness with vast empty hallway behind subject to emphasize vulnerability.',
    shotSize: 'medium-wide',
    angle: 'eye-level',
    composition: 'negative-space',
    movement: 'static',
    fov: 46,
    distance: 10.6,
    camHeight: 3.9,
    targetHeight: 3.1,
    azimuthDeg: 16,
    suggestedDurationSec: [1.8, 3.2],
    compatibleTransitions: ['hard-cut', 'match-cut'],
    lightingMoodHint: 'cold-isolated',
    blockingHint: 'Place subject off-center looking into deep shadowed corridor.',
    constraints: ['Keep rim light bright enough for silhouette clarity'],
  }),

  // Discovery & Mystery
  disc_clue_insert: makePreset({
    id: 'disc_clue_insert',
    name: 'Clean Clue Insert Shot',
    category: 'discovery',
    purpose: 'Isolate a key physical clue (pencil, note, handle) well above mobile caption area.',
    shotSize: 'insert',
    angle: 'high-angle',
    composition: 'center',
    movement: 'dolly-in',
    fov: 34,
    distance: 5.4,
    camHeight: 2.35,
    targetHeight: 0.25,
    azimuthDeg: 28,
    useProp: true,
    easing: 'easeOutCubic',
    motionAmount: 1.1,
    suggestedDurationSec: [1.5, 3.0],
    compatibleTransitions: ['reaction-cut', 'match-cut', 'hard-cut'],
    lightingMoodHint: 'mysterious',
    blockingHint: 'Keep floor prop clear of locker door sweep path.',
    constraints: ['Target prop sits in middle third, clear of bottom 22% caption zone'],
  }),
  disc_approach_track: makePreset({
    id: 'disc_approach_track',
    name: 'Approach Rear-Three-Quarter Track',
    category: 'discovery',
    purpose: 'Follow protagonist cautiously approaching the anomaly or mystery door.',
    shotSize: 'medium-wide',
    angle: 'rear-tracking',
    composition: 'leading-lines',
    movement: 'track-forward',
    fov: 44,
    distance: 8.6,
    camHeight: 4.1,
    targetHeight: 3.2,
    azimuthDeg: 148,
    motionAmount: 1.8,
    suggestedDurationSec: [2.0, 3.8],
    compatibleTransitions: ['cut-on-action', 'hard-cut'],
    lightingMoodHint: 'mysterious',
    blockingHint: 'Character walks directly toward hero prop.',
    constraints: ['Avoid clipping rear wall'],
  }),
  mys_eyeline_reveal: makePreset({
    id: 'mys_eyeline_reveal',
    name: 'Eyeline Match Reveal',
    category: 'mystery',
    purpose: 'Show precisely what just captured the character’s gaze.',
    shotSize: 'pov',
    angle: 'eye-level',
    composition: 'center',
    movement: 'push-in-reveal',
    fov: 48,
    distance: 6.2,
    camHeight: 4.1,
    targetHeight: 2.8,
    azimuthDeg: 18,
    useProp: true,
    motionAmount: 1.2,
    suggestedDurationSec: [1.5, 2.8],
    compatibleTransitions: ['reaction-cut', 'hard-cut'],
    lightingMoodHint: 'mysterious',
    blockingHint: 'Follow character lookTarget immediately into reveal.',
    constraints: ['Ensure unobstructed line of sight to prop'],
  }),

  // Comedy
  com_wide_context: makePreset({
    id: 'com_wide_context',
    name: 'Wide Physical Comedy Context',
    category: 'comedy',
    purpose: 'Keep full body and prop slapstick visible so physical humor lands cleanly.',
    shotSize: 'full-body',
    angle: 'eye-level',
    composition: 'center',
    movement: 'static',
    fov: 46,
    distance: 12.2,
    camHeight: 3.5,
    targetHeight: 2.5,
    azimuthDeg: 12,
    useMidpoint: true,
    suggestedDurationSec: [1.8, 3.6],
    compatibleTransitions: ['hard-cut', 'reaction-cut'],
    lightingMoodHint: 'comedic',
    blockingHint: 'Give pratfall clearance around furniture/walls.',
    constraints: ['Keep full silhouette visible above captions'],
  }),
  com_whip_reveal: makePreset({
    id: 'com_whip_reveal',
    name: 'Comedic Whip-Pan Reveal',
    category: 'comedy',
    purpose: 'Snap from calm setup to absurd visual consequence for comedic timing.',
    shotSize: 'medium',
    angle: 'eye-level',
    composition: 'rule-of-thirds-right',
    movement: 'whip-pan',
    fov: 42,
    distance: 7.8,
    camHeight: 3.9,
    targetHeight: 3.4,
    azimuthDeg: 20,
    easing: 'easeInOutCubic',
    motionAmount: 1.8,
    suggestedDurationSec: [1.4, 2.6],
    compatibleTransitions: ['whip-pan', 'hard-cut'],
    lightingMoodHint: 'playful',
    blockingHint: 'Place reveal prop/actor off-axis for crisp whip motion.',
    constraints: ['Keep pan brief and readable'],
  }),

  // Emotional
  emo_isolated_space: makePreset({
    id: 'emo_isolated_space',
    name: 'Emotional Negative-Space MCU',
    category: 'emotional',
    purpose: 'Convey loneliness, doubt, or quiet empathy through restrained off-center framing.',
    shotSize: 'medium-close-up',
    angle: 'eye-level',
    composition: 'negative-space',
    movement: 'dolly-in',
    fov: 36,
    distance: 6.2,
    camHeight: 4.15,
    targetHeight: 4.15,
    azimuthDeg: 26,
    easing: 'smoothDamp',
    motionAmount: 0.7,
    suggestedDurationSec: [2.4, 4.5],
    compatibleTransitions: ['l-cut', 'cross-dissolve', 'hard-cut'],
    lightingMoodHint: 'emotional',
    blockingHint: 'Warm key + cool fill/rim for emotional contrast.',
    constraints: ['Hold steady without shake'],
  }),
  emo_quiet_push: makePreset({
    id: 'emo_quiet_push',
    name: 'Quiet Intimate Push-In',
    category: 'emotional',
    purpose: 'Gentle micro dolly toward face during heartfelt narration or realization.',
    shotSize: 'close-up',
    angle: 'eye-level',
    composition: 'subject-isolation',
    movement: 'dolly-in',
    fov: 34,
    distance: 5.2,
    camHeight: 4.35,
    targetHeight: 4.35,
    azimuthDeg: 18,
    easing: 'cubicBezier',
    motionAmount: 0.65,
    suggestedDurationSec: [2.2, 4.2],
    compatibleTransitions: ['cross-dissolve', 'fade-black'],
    lightingMoodHint: 'peaceful',
    blockingHint: 'Minimal movement, soft expression shift.',
    constraints: ['Zero abrupt acceleration'],
  }),

  // Action
  act_front_lead: makePreset({
    id: 'act_front_lead',
    name: 'Front Tracking Lead Shot',
    category: 'action',
    purpose: 'Retreat smoothly ahead of a walking or running character to showcase expression + speed.',
    shotSize: 'medium-wide',
    angle: 'front-tracking',
    composition: 'center',
    movement: 'lead',
    fov: 46,
    distance: 8.8,
    camHeight: 3.4,
    targetHeight: 3.2,
    azimuthDeg: 8,
    motionAmount: 2.2,
    handheld: true,
    shake: 0.22,
    suggestedDurationSec: [1.8, 3.5],
    compatibleTransitions: ['cut-on-action', 'hard-cut'],
    lightingMoodHint: 'dramatic',
    blockingHint: 'Maintain clean forward path with zero blocking props.',
    constraints: ['Use mild handheld breathing, avoid nausea jitter'],
  }),
  act_arc_hero: makePreset({
    id: 'act_arc_hero',
    name: 'Dramatic Hero Arc',
    category: 'action',
    purpose: 'Sweep gracefully around protagonist/reveal to showcase 3D volume and environment.',
    shotSize: 'medium',
    angle: 'low-angle',
    composition: 'subject-isolation',
    movement: 'arc',
    fov: 42,
    distance: 7.8,
    camHeight: 2.3,
    targetHeight: 3.4,
    azimuthDeg: 16,
    arcDeg: 38,
    easing: 'easeInOutCubic',
    suggestedDurationSec: [2.2, 4.0],
    compatibleTransitions: ['hard-cut', 'match-cut'],
    lightingMoodHint: 'dramatic',
    blockingHint: 'Check room walls along entire arc sweep.',
    constraints: ['Clamp every arc sample inside room bounds'],
  }),

  // Reveal
  rev_door_swing: makePreset({
    id: 'rev_door_swing',
    name: 'Door-Open Reveal Shot',
    category: 'reveal',
    purpose: 'Stand on the open side of a hinged locker/door so swinging it reveals the interior clue.',
    shotSize: 'medium-close-up',
    angle: 'three-quarter',
    composition: 'layered',
    movement: 'push-in-reveal',
    fov: 38,
    distance: 6.0,
    camHeight: 4.1,
    targetHeight: 3.85,
    azimuthDeg: 32,
    useProp: true,
    easing: 'easeOutCubic',
    motionAmount: 1.0,
    shake: 0.08,
    suggestedDurationSec: [2.0, 3.8],
    compatibleTransitions: ['reaction-cut', 'hard-cut'],
    lightingMoodHint: 'mysterious',
    blockingHint: 'Place camera opposite door hinge arc so door never blocks the lens.',
    constraints: ['Verify interior prop is lit by practical/key light'],
  }),
  rev_crane_drop: makePreset({
    id: 'rev_crane_drop',
    name: 'Crane Drop Reveal',
    category: 'reveal',
    purpose: 'Descend smoothly from upper architecture to unveil the focal subject below.',
    shotSize: 'medium-wide',
    angle: 'high-angle',
    composition: 'symmetrical',
    movement: 'crane-down',
    fov: 46,
    distance: 11.4,
    camHeight: 6.6,
    targetHeight: 2.9,
    azimuthDeg: 14,
    motionAmount: 2.4,
    useMidpoint: true,
    suggestedDurationSec: [2.2, 4.0],
    compatibleTransitions: ['hard-cut', 'match-cut'],
    lightingMoodHint: 'dramatic',
    blockingHint: 'Actors look up or hold tableau pose during drop.',
    constraints: ['Stay below ceiling height'],
  }),

  // Ending
  end_resolution_pullback: makePreset({
    id: 'end_resolution_pullback',
    name: 'Closing Pull-Back Button',
    category: 'ending',
    purpose: 'Calmly retreat from protagonist/duo to give the story a resonant final punctuation.',
    shotSize: 'medium',
    angle: 'eye-level',
    composition: 'balanced',
    movement: 'pull-back-reveal',
    fov: 40,
    distance: 6.2,
    camHeight: 4.0,
    targetHeight: 3.6,
    azimuthDeg: 12,
    useMidpoint: true,
    easing: 'easeInOutCubic',
    motionAmount: 2.6,
    suggestedDurationSec: [2.4, 4.5],
    compatibleTransitions: ['fade-black', 'hard-cut'],
    lightingMoodHint: 'warm-welcoming',
    blockingHint: 'End with deadpan/smile button beat.',
    constraints: ['Reserve fade-black strictly for final 0.45s'],
  }),
};

export function listShotPresets(category?: ShotCategory): ShotLibraryPreset[] {
  const all = Object.values(SHOT_LIBRARY);
  return category ? all.filter((p) => p.category === category) : all;
}

export function getShotPreset(id: string): ShotLibraryPreset | undefined {
  return SHOT_LIBRARY[id];
}
