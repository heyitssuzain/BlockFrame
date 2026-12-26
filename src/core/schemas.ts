import { z } from 'zod';

/**
 * Canonical Zod validation schemas for BLOCKFRAME Ultimate.
 * Compatible with v1.0.0 templates and extended for full production workflows.
 */

export const Vec3Schema = z.tuple([z.number().finite(), z.number().finite(), z.number().finite()]);
export const HexColorSchema = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Expected 6-digit hex color like #2d6cdf');
export const RigTypeSchema = z.enum(['R6', 'R15']);
export const AspectRatioSchema = z.enum(['9:16', '16:9', '1:1']);
export const QualityTierSchema = z.enum(['draft', 'preview', 'high', 'final']);

export const FaceExpressionSchema = z.enum([
  'neutral',
  'happy',
  'smirk',
  'surprised',
  'shocked',
  'worried',
  'angry',
  'sad',
  'blink',
  'talk_a',
  'talk_o',
  'deadpan',
]);

export const AnimationClipNameSchema = z.enum([
  'idle',
  'walk',
  'run',
  'jump',
  'fall',
  'turn',
  'wave',
  'point',
  'sit',
  'crouch',
  'react',
  'talk',
  'surprised',
  'comedy_fall',
  'interact',
]);

export const EnvironmentPresetSchema = z.enum([
  'school-hallway',
  'classroom',
  'house-room',
  'street',
  'shop',
  'park-outdoor',
]);

export const LightingPresetSchema = z.enum([
  'daylight',
  'sunset',
  'night',
  'interior-warm',
  'horror',
  'mystery',
  'school-interior',
  'street',
  'dramatic-spotlight',
  'soft-studio',
]);

export const CameraShotTypeSchema = z.enum([
  'extreme-wide',
  'establishing-wide',
  'wide-action',
  'full-body',
  'medium-wide',
  'medium-dialogue',
  'medium',
  'medium-close-up',
  'close-up',
  'extreme-close-up',
  'insert',
  'reaction',
  'two-shot',
  'over-the-shoulder',
  'pov',
  'tracking',
  'dolly',
  'pan-tilt',
  'follow',
  'orbit',
  'low-angle-hero',
  'high-angle',
  'static',
]);

export const CameraShotSizeSchema = z.enum([
  'extreme-wide',
  'establishing-wide',
  'full-body',
  'medium-wide',
  'medium',
  'medium-dialogue',
  'medium-close-up',
  'close-up',
  'extreme-close-up',
  'insert',
  'reaction',
  'two-shot',
  'over-the-shoulder',
  'pov',
]);

export const CameraAngleSchema = z.enum([
  'eye-level',
  'low-angle',
  'high-angle',
  'ground-level',
  'birds-eye',
  'overhead',
  'dutch',
  'profile',
  'three-quarter',
  'rear-tracking',
  'front-tracking',
]);

export const CompositionRuleSchema = z.enum([
  'rule-of-thirds-left',
  'rule-of-thirds-right',
  'center',
  'symmetrical',
  'leading-lines',
  'negative-space',
  'foreground-frame',
  'layered',
  'balanced',
  'subject-isolation',
  'depth-based',
  'frame-within-frame',
  'off-center',
]);

export const CameraMovementTypeSchema = z.enum([
  'static',
  'dolly-in',
  'dolly-out',
  'track-left',
  'track-right',
  'track-forward',
  'track-backward',
  'pan',
  'tilt',
  'orbit',
  'arc',
  'crane-up',
  'crane-down',
  'pedestal-up',
  'pedestal-down',
  'push-in-reveal',
  'pull-back-reveal',
  'follow',
  'lead',
  'ots-drift',
  'handheld',
  'whip-pan',
  'rack-target',
]);

export const LightingMoodSchema = z.enum([
  'warm-welcoming',
  'cold-isolated',
  'suspenseful',
  'mysterious',
  'emotional',
  'dramatic',
  'playful',
  'comedic',
  'peaceful',
  'nighttime-cinematic',
]);

export const CameraEasingSchema = z.enum([
  'linear',
  'easeInCubic',
  'easeOutCubic',
  'easeInOutCubic',
  'easeOutExpo',
  'easeInOutQuad',
  'easeInQuad',
  'easeOutQuad',
  'cubicBezier',
  'smoothDamp',
  'spring',
]);

export const TransitionTypeSchema = z.enum([
  'hard-cut',
  'match-cut',
  'cut-on-action',
  'reaction-cut',
  'j-cut',
  'l-cut',
  'cross-dissolve',
  'fade-black',
  'whip-pan',
]);

// --- Character ---
export const AccessorySchema = z.object({
  type: z.enum(['backpack', 'cap', 'glasses', 'scarf', 'headphones', 'hat', 'watch', 'notebook', 'badge']),
  color: HexColorSchema,
  mount: z.enum(['head', 'torso-back', 'torso-front', 'left-hand', 'right-hand']).default('head'),
});

export const CharacterSchema = z.object({
  schemaVersion: z.string().default('1.0.0'),
  characterId: z.string().min(1),
  displayName: z.string().min(1),
  role: z.string().default('supporting'),
  rig: RigTypeSchema.default('R6'),
  appearance: z.object({
    skinColor: HexColorSchema,
    shirtColor: HexColorSchema,
    pantsColor: HexColorSchema,
    shoeColor: HexColorSchema.optional(),
    hairStyle: z
      .enum(['none', 'bob-blocky', 'short-spiky', 'side-part', 'ponytail', 'curly-blocky', 'beanie'])
      .default('short-spiky'),
    hairColor: HexColorSchema.default('#2b1e16'),
    accessories: z.array(AccessorySchema).default([]),
    material: z
      .object({
        roughness: z.number().min(0).max(1).default(0.38),
        metalness: z.number().min(0).max(1).default(0.04),
      })
      .default({ roughness: 0.38, metalness: 0.04 }),
  }),
  expressions: z
    .object({
      defaultFace: FaceExpressionSchema.default('neutral'),
      available: z.array(FaceExpressionSchema).default([
        'neutral',
        'happy',
        'smirk',
        'surprised',
        'shocked',
        'worried',
        'angry',
        'sad',
        'blink',
        'talk_a',
        'talk_o',
        'deadpan',
      ]),
    })
    .default({}),
  voiceBinding: z
    .object({
      speakerId: z.string(),
      delivery: z.string().default('natural'),
      providerVoiceRef: z.string().default('RESOLVE_FROM_ENV_OR_IMPORT'),
    })
    .optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  continuityLocked: z.boolean().default(true),
});

// --- Story & Storyboard ---
export const StoryGenreSchema = z.enum(['mystery', 'comedy', 'suspense', 'emotional', 'adventure', 'slice-of-life']);

export const StorySceneBeatSchema = z.object({
  sceneId: z.string().min(1),
  order: z.number().int().min(1),
  durationSec: z.number().positive(),
  location: EnvironmentPresetSchema,
  lighting: LightingPresetSchema,
  act: z.enum(['hook', 'setup', 'conflict', 'escalation', 'twist', 'climax', 'payoff']),
  summary: z.string().min(1),
  characters: z.array(z.string().min(1)),
  actions: z.array(z.string().min(1)),
  dialogue: z.array(
    z.object({
      lineId: z.string().min(1),
      speakerId: z.string().min(1),
      text: z.string().min(1),
      emotion: z.string().default('neutral'),
      durationSec: z.number().positive().optional(),
    })
  ),
  cameraInstruction: z.string().min(1),
  shotType: CameraShotTypeSchema,
  animationClips: z.record(z.string(), AnimationClipNameSchema),
  audioCues: z.array(z.string()),
  transition: TransitionTypeSchema.default('hard-cut'),
  expectedVisualResult: z.string().min(1),
});

export const StorySchema = z.object({
  schemaVersion: z.string().default('2.0.0'),
  title: z.string().min(1),
  genre: StoryGenreSchema,
  targetDurationSec: z.number().positive(),
  premise: z.string().min(1),
  hook: z.string().min(1),
  endingPayoff: z.string().min(1),
  visualStorytellingNotes: z.array(z.string()).default([]),
  characterMotivations: z.record(z.string(), z.string()),
  retentionScore: z.number().min(0).max(100),
  pacingNotes: z.array(z.string()).default([]),
  scenes: z.array(StorySceneBeatSchema).min(1),
});

export const StoryboardShotSchema = z.object({
  shotId: z.string().min(1),
  sceneId: z.string().optional(),
  startSec: z.number().min(0),
  endSec: z.number().positive(),
  location: z.string().optional(),
  framing: z.string().min(1),
  cameraMotion: z.string().min(1),
  action: z.string().min(1),
  dialogueLineIds: z.array(z.string()).default([]),
  sfx: z.array(z.string()).default([]),
  transitionOut: TransitionTypeSchema.default('hard-cut'),
});

export const StoryboardSchema = z.object({
  schemaVersion: z.string().default('1.0.0'),
  title: z.string().min(1),
  aspectRatio: AspectRatioSchema.default('9:16'),
  fps: z.union([z.literal(24), z.literal(30), z.literal(60)]).default(30),
  totalDurationSec: z.number().positive(),
  shots: z.array(StoryboardShotSchema).min(1),
});

// --- Scene ---
export const KeyframeVec3Schema = z.object({
  t: z.number().min(0),
  value: Vec3Schema,
});

export const ActorClipTrackSchema = z.object({
  clip: AnimationClipNameSchema,
  startSec: z.number().min(0),
  endSec: z.number().positive(),
  speed: z.number().positive().default(1),
  blendIn: z.number().min(0).default(0.15),
  blendOut: z.number().min(0).default(0.1),
  targetPosition: Vec3Schema.optional(),
});

export const ActorExpressionCueSchema = z.object({
  atSec: z.number().min(0),
  face: FaceExpressionSchema,
});

export const ActorLookTargetSchema = z.object({
  startSec: z.number().min(0),
  endSec: z.number().positive(),
  targetId: z.string().min(1),
});

export const SceneActorSchema = z.object({
  actorId: z.string().min(1),
  characterRef: z.string().optional(),
  rig: RigTypeSchema.default('R6'),
  spawn: z.object({
    position: Vec3Schema,
    rotationY: z.number().finite().default(0),
  }),
  clips: z.array(ActorClipTrackSchema).default([]),
  expressions: z.array(ActorExpressionCueSchema).default([]),
  lookTargets: z.array(ActorLookTargetSchema).default([]),
  heldProp: z.string().optional(),
  blockingRole: z.enum(['hero', 'partner', 'foreground', 'midground', 'background']).optional(),
  screenSide: z.enum(['left', 'right', 'center']).optional(),
  faceTowardTarget: z.boolean().optional(),
  moveAlongDirection: z.boolean().optional(),
});

export const ScenePropSchema = z.object({
  propId: z.string().min(1),
  type: z.string().min(1),
  position: Vec3Schema,
  rotationY: z.number().finite().default(0),
  scale: z.number().positive().default(1),
  color: HexColorSchema.optional(),
  interactive: z.boolean().default(false),
  keyframes: z
    .array(
      z.object({
        t: z.number().min(0),
        position: Vec3Schema.optional(),
        rotationY: z.number().finite().optional(),
        doorOpenAngle: z.number().finite().optional(),
      })
    )
    .optional(),
});

export const EnvironmentModuleSchema = z.object({
  type: z.string().min(1),
  count: z.number().int().min(1).default(1),
  side: z.enum(['north', 'south', 'east', 'west', 'center']).optional(),
  color: HexColorSchema.optional(),
  startZ: z.number().finite().optional(),
  position: Vec3Schema.optional(),
});

export const SceneEnvironmentSchema = z.object({
  preset: z.string().min(1),
  dimensions: z
    .object({
      width: z.number().positive(),
      height: z.number().positive(),
      depth: z.number().positive(),
    })
    .default({ width: 12, height: 11, depth: 40 }),
  floorY: z.number().finite().default(0),
  removableWalls: z.array(z.string()).default(['wall_south']),
  modules: z.array(EnvironmentModuleSchema).default([]),
  gltfRef: z.string().optional(),
});

export const PracticalLightSchema = z.object({
  id: z.string().min(1),
  kind: z.enum(['point', 'spot']).default('point'),
  color: HexColorSchema.default('#ffdfa8'),
  intensity: z.number().min(0).default(12),
  position: Vec3Schema,
  target: Vec3Schema.optional(),
  distance: z.number().positive().default(18),
  decay: z.number().min(0).default(1.8),
  angle: z.number().min(0.05).max(Math.PI / 2).optional(),
  penumbra: z.number().min(0).max(1).optional(),
  castShadow: z.boolean().default(false),
});

export const SceneLightingSchema = z.object({
  preset: z.string().default('school-interior'),
  mood: LightingMoodSchema.optional(),
  locationId: z.string().optional(),
  keyColor: HexColorSchema.optional(),
  keyIntensity: z.number().min(0).optional(),
  keyPosition: Vec3Schema.optional(),
  hemiSky: HexColorSchema.optional(),
  hemiGround: HexColorSchema.optional(),
  hemiIntensity: z.number().min(0).optional(),
  rimColor: HexColorSchema.optional(),
  rimIntensity: z.number().min(0).optional(),
  rimPosition: Vec3Schema.optional(),
  fillColor: HexColorSchema.optional(),
  fillIntensity: z.number().min(0).optional(),
  fillPosition: Vec3Schema.optional(),
  practicalLights: z.array(PracticalLightSchema).optional(),
  fog: z
    .object({
      color: HexColorSchema,
      near: z.number().min(0),
      far: z.number().positive(),
    })
    .optional(),
  exposure: z.number().positive().default(1.02),
});

export const KeyframeScalarSchema = z.object({
  t: z.number().min(0),
  value: z.number().finite(),
});

export const ShotDirectorNoteSchema = z.object({
  audienceFocus: z.string(),
  characterEmotion: z.string(),
  informationRevealed: z.string(),
  visualDominance: z.string(),
  whereToLook: z.string(),
  cameraCommunicates: z.string(),
  shouldMove: z.boolean(),
  enteringElement: z.string().optional(),
  hiddenUntilReveal: z.string().optional(),
  connectionToNext: z.string(),
});

export const CameraShotSchema = z.object({
  id: z.string().min(1),
  startSec: z.number().min(0),
  endSec: z.number().positive(),
  type: z.string().default('medium'),
  shotSize: CameraShotSizeSchema.optional(),
  angle: CameraAngleSchema.optional(),
  composition: CompositionRuleSchema.optional(),
  movement: CameraMovementTypeSchema.optional(),
  projection: z.enum(['perspective', 'orthographic']).optional(),
  orthoSize: z.number().positive().optional(),
  fov: z.number().min(15).max(110).default(44),
  fovKeyframes: z.array(KeyframeScalarSchema).optional(),
  rollDeg: z.number().min(-45).max(45).optional(),
  rollKeyframes: z.array(KeyframeScalarSchema).optional(),
  easing: CameraEasingSchema.default('easeInOutCubic'),
  bezier: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
  springStiffness: z.number().positive().optional(),
  springDamping: z.number().positive().optional(),
  positionKeyframes: z.array(KeyframeVec3Schema).min(1),
  targetKeyframes: z.array(KeyframeVec3Schema).min(1),
  followActorId: z.string().optional(),
  followOffset: Vec3Schema.optional(),
  followRelativeToActor: z.boolean().optional(),
  shakeIntensity: z.number().min(0).max(1.5).default(0),
  handheldMode: z.boolean().optional(),
  transitionOut: TransitionTypeSchema.default('hard-cut'),
  cutMotivation: z.string().optional(),
  jCutSec: z.number().min(0).optional(),
  lCutSec: z.number().min(0).optional(),
  purpose: z.string().optional(),
  subjectIds: z.array(z.string()).optional(),
  dominantSubjectId: z.string().optional(),
  revealPropId: z.string().optional(),
  axisId: z.string().optional(),
  screenDirection: z.enum(['left-to-right', 'right-to-left', 'toward-camera', 'away-from-camera', 'neutral']).optional(),
  presetId: z.string().optional(),
  directorNote: ShotDirectorNoteSchema.optional(),
  dof: z
    .object({
      enabled: z.boolean().default(false),
      focusDistance: z.number().positive().default(8),
      aperture: z.number().positive().default(0.015),
    })
    .optional(),
});

export const SceneAudioCueSchema = z.object({
  id: z.string().min(1),
  atSec: z.number().min(0),
  sfxRef: z.string().min(1),
  gainDb: z.number().min(-60).max(12).default(-6),
  durationSec: z.number().positive().optional(),
});

export const SceneSchema = z.object({
  schemaVersion: z.string().default('1.0.0'),
  sceneId: z.string().min(1),
  seed: z.number().int().min(0).default(101),
  fps: z.union([z.literal(24), z.literal(30), z.literal(60)]).default(30),
  durationSec: z.number().positive(),
  environment: SceneEnvironmentSchema,
  lighting: SceneLightingSchema,
  actors: z.array(SceneActorSchema).default([]),
  props: z.array(ScenePropSchema).default([]),
  shots: z.array(CameraShotSchema).min(1),
  audioCues: z.array(SceneAudioCueSchema).default([]),
  directorPlan: z.record(z.string(), z.unknown()).optional(),
});

// --- Audio & Voiceover ---
export const DialogueLineSchema = z.object({
  lineId: z.string().min(1),
  speakerId: z.string().min(1),
  sceneId: z.string().optional(),
  startSec: z.number().min(0),
  endSec: z.number().positive(),
  text: z.string().min(1),
  direction: z.string().optional(),
  audioPath: z.string().optional(),
  isPlaceholder: z.boolean().default(false),
});

export const DialogueManifestSchema = z.object({
  schemaVersion: z.string().default('1.0.0'),
  language: z.string().default('en-US'),
  castingSheet: z
    .array(
      z.object({
        speakerId: z.string().min(1),
        characterRef: z.string().optional(),
        profile: z.string().default('natural'),
        voiceSource: z.string().default('tts-adapter-or-imported'),
      })
    )
    .default([]),
  lines: z.array(DialogueLineSchema).default([]),
});

export const VoiceoverManifestSchema = z.object({
  schemaVersion: z.string().default('1.0.0'),
  narratorId: z.string().default('narrator'),
  language: z.string().default('en-US'),
  targetLoudnessLufs: z.number().default(-15),
  pronunciationDictionary: z.record(z.string(), z.string()).default({}),
  segments: z
    .array(
      z.object({
        lineId: z.string().min(1),
        sceneId: z.string().optional(),
        startSec: z.number().min(0),
        endSec: z.number().positive(),
        text: z.string().min(1),
        direction: z.string().optional(),
        audioPath: z.string().optional(),
        isPlaceholder: z.boolean().default(false),
      })
    )
    .default([]),
});

export const AudioMixSchema = z.object({
  schemaVersion: z.string().default('1.0.0'),
  sampleRate: z.literal(48000).default(48000),
  channels: z.union([z.literal(1), z.literal(2)]).default(2),
  masterTarget: z
    .object({
      integratedLufs: z.number().default(-15),
      truePeakDbtp: z.number().default(-1),
      lra: z.number().default(9),
    })
    .default({ integratedLufs: -15, truePeakDbtp: -1, lra: 9 }),
  ducking: z
    .object({
      enabled: z.boolean().default(true),
      duckDbUnderSpeech: z.number().default(-12),
      attackMs: z.number().positive().default(40),
      releaseMs: z.number().positive().default(320),
    })
    .default({ enabled: true, duckDbUnderSpeech: -12, attackMs: 40, releaseMs: 320 }),
  stems: z.record(z.string(), z.string()).default({}),
  musicCues: z
    .array(
      z.object({
        cueId: z.string().min(1),
        assetRef: z.string().min(1),
        startSec: z.number().min(0),
        endSec: z.number().positive(),
        fadeInSec: z.number().min(0).default(0.3),
        fadeOutSec: z.number().min(0).default(0.4),
        baseGainDb: z.number().min(-60).max(12).default(-18),
      })
    )
    .default([]),
  sfxCues: z
    .array(
      z.object({
        cueId: z.string().min(1),
        assetRef: z.string().min(1),
        atSec: z.number().min(0),
        gainDb: z.number().min(-60).max(12).default(-6),
        durationSec: z.number().positive().optional(),
      })
    )
    .default([]),
  ambienceCues: z
    .array(
      z.object({
        cueId: z.string().min(1),
        assetRef: z.string().min(1),
        startSec: z.number().min(0),
        endSec: z.number().positive(),
        fadeInSec: z.number().min(0).default(0.5),
        fadeOutSec: z.number().min(0).default(0.5),
        baseGainDb: z.number().min(-60).max(12).default(-26),
      })
    )
    .default([]),
});

// --- Asset Manifest ---
export const AssetManifestSchema = z.object({
  schemaVersion: z.string().default('1.0.0'),
  projectId: z.string().min(1),
  updatedAt: z.string().default(() => new Date().toISOString().slice(0, 10)),
  policy: z
    .object({
      blockUnknownLicenses: z.boolean().default(true),
      requireVoiceConsent: z.boolean().default(true),
    })
    .default({ blockUnknownLicenses: true, requireVoiceConsent: true }),
  assets: z
    .array(
      z.object({
        assetId: z.string().min(1),
        type: z.string().min(1),
        path: z.string().min(1),
        license: z.string().min(1),
        author: z.string().optional(),
        sourceUrl: z.string().optional(),
        sha256: z.string().optional(),
        consentConfirmed: z.boolean().optional(),
        notes: z.string().optional(),
      })
    )
    .default([]),
});

// --- Project Manifest ---
export const ProjectSchema = z.object({
  schemaVersion: z.string().default('1.0.0'),
  projectId: z.string().min(1),
  title: z.string().min(1),
  seed: z.number().int().min(0).default(4201),
  aspectRatio: AspectRatioSchema.default('9:16'),
  fps: z.union([z.literal(24), z.literal(30), z.literal(60)]).default(30),
  previewResolution: z.string().regex(/^\d+x\d+$/).default('1080x1920'),
  finalResolution: z.string().regex(/^\d+x\d+$/).default('1080x1920'),
  durationSec: z.number().positive(),
  renderer: z
    .object({
      primary: z.enum(['Remotion', 'ChromeWebGL2', 'FFmpeg']).default('Remotion'),
      engine: z.string().default('three-webgl2'),
      optionalFallback: z.string().optional(),
      physics: z.string().optional(),
    })
    .default({ primary: 'Remotion', engine: 'three-webgl2' }),
  rigDefault: RigTypeSchema.default('R6'),
  language: z.string().default('en-US'),
  storyboardRef: z.string().optional(),
  storyRef: z.string().optional(),
  characters: z.array(z.string()).default([]),
  scenes: z.array(z.string()).min(1),
  audio: z
    .object({
      voiceoverRef: z.string().optional(),
      dialogueRef: z.string().optional(),
      mixRef: z.string().optional(),
      masterWav: z.string().optional(),
    })
    .optional(),
  subtitles: z
    .object({
      srt: z.string().optional(),
      vtt: z.string().optional(),
      burnIn: z.boolean().default(true),
    })
    .optional(),
  assetManifestRef: z.string().optional(),
  deliverables: z.array(z.string()).default([
    'MP4',
    'Editable Project',
    'Storyboard',
    'Voiceover',
    'Dialogue',
    'Subtitles',
    'Asset Manifest',
    'Render Report',
  ]),
});

// --- Subtitles ---
export const SubtitleWordTimingSchema = z.object({
  word: z.string(),
  startSec: z.number().min(0),
  endSec: z.number().positive(),
});

export const SubtitleCueSchema = z.object({
  index: z.number().int().min(1),
  startSec: z.number().min(0),
  endSec: z.number().positive(),
  speaker: z.string().optional(),
  text: z.string().min(1),
  isNarration: z.boolean().default(false),
  words: z.array(SubtitleWordTimingSchema).optional(),
});
