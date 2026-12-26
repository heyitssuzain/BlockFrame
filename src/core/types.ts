import { z } from 'zod';
import {
  AccessorySchema,
  AnimationClipNameSchema,
  AspectRatioSchema,
  AssetManifestSchema,
  AudioMixSchema,
  CameraAngleSchema,
  CameraEasingSchema,
  CameraMovementTypeSchema,
  CameraShotSchema,
  CameraShotSizeSchema,
  CharacterSchema,
  CompositionRuleSchema,
  DialogueLineSchema,
  DialogueManifestSchema,
  EnvironmentPresetSchema,
  FaceExpressionSchema,
  LightingMoodSchema,
  LightingPresetSchema,
  PracticalLightSchema,
  ProjectSchema,
  QualityTierSchema,
  RigTypeSchema,
  SceneActorSchema,
  SceneEnvironmentSchema,
  SceneLightingSchema,
  ScenePropSchema,
  SceneSchema,
  ShotDirectorNoteSchema,
  StoryboardSchema,
  StoryboardShotSchema,
  StoryGenreSchema,
  StorySceneBeatSchema,
  StorySchema,
  SubtitleCueSchema,
  SubtitleWordTimingSchema,
  TransitionTypeSchema,
  VoiceoverManifestSchema,
} from './schemas.js';

export type Vec3 = [number, number, number];
export type RigType = z.infer<typeof RigTypeSchema>;
export type AspectRatio = z.infer<typeof AspectRatioSchema>;
export type QualityTier = z.infer<typeof QualityTierSchema>;
export type FaceExpression = z.infer<typeof FaceExpressionSchema>;
export type AnimationClipName = z.infer<typeof AnimationClipNameSchema>;
export type EnvironmentPreset = z.infer<typeof EnvironmentPresetSchema>;
export type LightingPreset = z.infer<typeof LightingPresetSchema>;
export type LightingMood = z.infer<typeof LightingMoodSchema>;
export type PracticalLightSpec = z.infer<typeof PracticalLightSchema>;
export type CameraEasing = z.infer<typeof CameraEasingSchema>;
export type CameraShotSize = z.infer<typeof CameraShotSizeSchema>;
export type CameraAngle = z.infer<typeof CameraAngleSchema>;
export type CompositionRule = z.infer<typeof CompositionRuleSchema>;
export type CameraMovementType = z.infer<typeof CameraMovementTypeSchema>;
export type ShotDirectorNote = z.infer<typeof ShotDirectorNoteSchema>;
export type TransitionType = z.infer<typeof TransitionTypeSchema>;
export type AccessorySpec = z.infer<typeof AccessorySchema>;
export type CharacterSpec = z.infer<typeof CharacterSchema>;
export type StoryGenre = z.infer<typeof StoryGenreSchema>;
export type StorySceneBeat = z.infer<typeof StorySceneBeatSchema>;
export type StorySpec = z.infer<typeof StorySchema>;
export type StoryboardShot = z.infer<typeof StoryboardShotSchema>;
export type StoryboardSpec = z.infer<typeof StoryboardSchema>;
export type SceneActor = z.infer<typeof SceneActorSchema>;
export type SceneProp = z.infer<typeof ScenePropSchema>;
export type SceneEnvironment = z.infer<typeof SceneEnvironmentSchema>;
export type SceneLighting = z.infer<typeof SceneLightingSchema>;
export type CameraShot = z.infer<typeof CameraShotSchema>;
export type SceneSpec = z.infer<typeof SceneSchema>;
export type DialogueLine = z.infer<typeof DialogueLineSchema>;
export type DialogueManifest = z.infer<typeof DialogueManifestSchema>;
export type VoiceoverManifest = z.infer<typeof VoiceoverManifestSchema>;
export type AudioMixManifest = z.infer<typeof AudioMixSchema>;
export type AssetManifest = z.infer<typeof AssetManifestSchema>;
export type ProjectManifest = z.infer<typeof ProjectSchema>;
export type SubtitleWordTiming = z.infer<typeof SubtitleWordTimingSchema>;
export type SubtitleCue = z.infer<typeof SubtitleCueSchema>;

export interface LoadedProject {
  rootDir: string;
  projectPath: string;
  project: ProjectManifest;
  storyboard?: StoryboardSpec;
  story?: StorySpec;
  characters: Map<string, CharacterSpec>;
  scenes: SceneSpec[];
  voiceover?: VoiceoverManifest;
  dialogue?: DialogueManifest;
  audioMix?: AudioMixManifest;
  assetManifest?: AssetManifest;
}

export interface ValidationIssue {
  severity: 'error' | 'warning';
  code: string;
  message: string;
  location?: string;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
}

export interface QualityPresetConfig {
  tier: QualityTier;
  shadowMapSize: number;
  antialias: boolean;
  textureSize: number;
  pixelRatio: number;
  enableShadows: boolean;
  crf: number;
  preset: string;
  audioBitrate: string;
  lowMemory: boolean;
}

export const QUALITY_PRESETS: Record<QualityTier, QualityPresetConfig> = {
  draft: {
    tier: 'draft',
    shadowMapSize: 512,
    antialias: false,
    textureSize: 128,
    pixelRatio: 1,
    enableShadows: false,
    crf: 28,
    preset: 'ultrafast',
    audioBitrate: '128k',
    lowMemory: true,
  },
  preview: {
    tier: 'preview',
    shadowMapSize: 1024,
    antialias: true,
    textureSize: 256,
    pixelRatio: 1,
    enableShadows: true,
    crf: 22,
    preset: 'veryfast',
    audioBitrate: '192k',
    lowMemory: true,
  },
  high: {
    tier: 'high',
    shadowMapSize: 2048,
    antialias: true,
    textureSize: 512,
    pixelRatio: 1,
    enableShadows: true,
    crf: 19,
    preset: 'medium',
    audioBitrate: '256k',
    lowMemory: false,
  },
  final: {
    tier: 'final',
    shadowMapSize: 2048,
    antialias: true,
    textureSize: 512,
    pixelRatio: 1,
    enableShadows: true,
    crf: 17,
    preset: 'slow',
    audioBitrate: '256k',
    lowMemory: false,
  },
};

export interface ResolutionPreset {
  id: string;
  label: string;
  aspectRatio: AspectRatio;
  width: number;
  height: number;
  requiresHighMemory?: boolean;
}

export const RESOLUTION_PRESETS: Record<string, ResolutionPreset> = {
  'shorts-540': { id: 'shorts-540', label: 'YouTube Shorts Draft (540x960)', aspectRatio: '9:16', width: 540, height: 960 },
  'shorts-1080': { id: 'shorts-1080', label: 'YouTube Shorts (1080x1920)', aspectRatio: '9:16', width: 1080, height: 1920 },
  'shorts-1440': { id: 'shorts-1440', label: 'YouTube Shorts 1440p (1440x2560)', aspectRatio: '9:16', width: 1440, height: 2560, requiresHighMemory: true },
  'landscape-720': { id: 'landscape-720', label: 'Landscape Draft (1280x720)', aspectRatio: '16:9', width: 1280, height: 720 },
  'landscape-1080': { id: 'landscape-1080', label: 'Standard Landscape (1920x1080)', aspectRatio: '16:9', width: 1920, height: 1080 },
  'landscape-4k': { id: 'landscape-4k', label: 'Landscape 4K (3840x2160)', aspectRatio: '16:9', width: 3840, height: 2160, requiresHighMemory: true },
  'square-1080': { id: 'square-1080', label: 'Square (1080x1080)', aspectRatio: '1:1', width: 1080, height: 1080 },
};
