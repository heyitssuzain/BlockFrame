import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, readJsonFile, resolveSafePath, sanitizeSlug, writeJsonFile } from '../core/paths.js';
import {
  AssetManifestSchema,
  AudioMixSchema,
  CharacterSchema,
  DialogueManifestSchema,
  ProjectSchema,
  SceneSchema,
  StoryboardSchema,
  StorySchema,
  VoiceoverManifestSchema,
} from '../core/schemas.js';
import type {
  CharacterSpec,
  EnvironmentPreset,
  LoadedProject,
  ProjectManifest,
  QualityTier,
  RigType,
  SceneSpec,
  StoryGenre,
  SubtitleCue,
} from '../core/types.js';
import { createCharacterFromPreset } from '../engine/characters/presets.js';
import { generateStory, storyToStoryboard } from '../engine/story/storyEngine.js';
import { buildSubtitleCues, writeSubtitleFiles } from '../engine/subtitles/subtitleEngine.js';
import { createTtsAdapter, synthesizeWithCache } from '../engine/voiceover/voiceoverEngine.js';
import { mixAudioTimeline, synthesizeProceduralAudio, type AudioMixTrack } from '../engine/audio/audioEngine.js';
import { renderProjectWithChrome, type ChromeRenderResult } from '../engine/render/chromeCapture.js';
import { runProjectQa, type QaReport } from '../engine/qa/qaEngine.js';
import { CAMERA_PRESETS } from '../engine/camera/cameraEngine.js';
import { directScene, inferCoveragePattern } from '../engine/director/cinematicDirector.js';
import { critiqueAndRefineScene } from '../engine/camera/previzAndCritique.js';

/**
 * Project Orchestrator: creates, loads, validates, builds audio/subtitles,
 * renders MP4, and runs QA for self-contained BLOCKFRAME projects.
 */

export interface CreateProjectOptions {
  prompt: string;
  outDir: string;
  projectId?: string;
  title?: string;
  genre?: StoryGenre;
  location?: EnvironmentPreset;
  durationSec?: number;
  aspectRatio?: '9:16' | '16:9' | '1:1';
  fps?: 24 | 30 | 60;
  rigDefault?: RigType;
  seed?: number;
}

function buildCameraKeyframesForBeat(
  shotType: string,
  startSec: number,
  endSec: number,
  actorPos: [number, number, number]
): {
  fov: number;
  easing: 'easeInOutCubic' | 'easeOutCubic' | 'linear';
  positionKeyframes: Array<{ t: number; value: [number, number, number] }>;
  targetKeyframes: Array<{ t: number; value: [number, number, number] }>;
} {
  const preset = CAMERA_PRESETS[shotType] ?? CAMERA_PRESETS.medium;
  const dist = preset.distanceStuds;
  const endDist = shotType === 'close-up' ? dist * 0.88 : dist * 0.82;
  const easing: 'easeInOutCubic' | 'easeOutCubic' | 'linear' =
    shotType === 'static'
      ? 'linear'
      : preset.easing === 'easeOutCubic' || preset.easing === 'easeOutExpo'
        ? 'easeOutCubic'
        : 'easeInOutCubic';
  return {
    fov: preset.fov,
    easing,
    positionKeyframes: [
      { t: startSec, value: [actorPos[0] + 0.8, preset.cameraY, actorPos[2] + dist] },
      { t: endSec, value: [actorPos[0] + 0.4, preset.cameraY - 0.1, actorPos[2] + endDist] },
    ],
    targetKeyframes: [
      { t: startSec, value: [actorPos[0], preset.targetY, actorPos[2]] },
      { t: endSec, value: [actorPos[0], preset.targetY + 0.05, actorPos[2]] },
    ],
  };
}

export function createProjectFromPrompt(opts: CreateProjectOptions): LoadedProject {
  const seed = opts.seed ?? 4201;
  const aspectRatio = opts.aspectRatio ?? '9:16';
  const fps = opts.fps ?? 30;
  const rigDefault: RigType = opts.rigDefault ?? 'R6';
  const story = generateStory({
    prompt: opts.prompt,
    title: opts.title,
    genre: opts.genre,
    location: opts.location,
    targetDurationSec: opts.durationSec ?? 42,
    seed,
    aspectRatio,
    fps,
    characters: ['maya', 'devon'],
  });

  const slug = sanitizeSlug(opts.projectId ?? story.title, 'blockframe-short');
  const rootDir = ensureDir(path.resolve(opts.outDir, slug));
  for (const sub of ['scenes', 'characters', 'audio/raw', 'audio/tts', 'audio/sfx', 'audio/music', 'audio/processed', 'subtitles', 'assets', 'renders', 'reports']) {
    ensureDir(path.join(rootDir, sub));
  }

  const storyboard = storyToStoryboard(story, { aspectRatio, fps });
  writeJsonFile(path.join(rootDir, 'story.json'), story);
  writeJsonFile(path.join(rootDir, 'storyboard.json'), storyboard);

  // Characters
  const maya = createCharacterFromPreset('maya', { rig: rigDefault });
  const devon = createCharacterFromPreset('devon', { rig: rigDefault });
  writeJsonFile(path.join(rootDir, 'characters/maya.json'), maya);
  writeJsonFile(path.join(rootDir, 'characters/devon.json'), devon);

  // Scenes + voiceover/dialogue manifests
  const sceneRefs: string[] = [];
  const voSegments: Array<{
    lineId: string;
    sceneId: string;
    startSec: number;
    endSec: number;
    text: string;
    direction: string;
    audioPath: string;
    isPlaceholder: boolean;
  }> = [];
  const dlgLines: Array<{
    lineId: string;
    speakerId: string;
    sceneId: string;
    startSec: number;
    endSec: number;
    text: string;
    direction: string;
    audioPath: string;
    isPlaceholder: boolean;
  }> = [];

  let globalCursor = 0;
  story.scenes.forEach((beat, idx) => {
    const sceneRef = `scenes/${beat.sceneId}.json`;
    sceneRefs.push(sceneRef);
    const actors = beat.characters.map((cid, ci) => {
      const xPos = beat.characters.length === 1 ? 0 : ci === 0 ? -1.4 : 1.6;
      const clipName = beat.animationClips[cid] ?? 'idle';
      return {
        actorId: cid,
        characterRef: `characters/${cid}.json`,
        rig: rigDefault,
        spawn: { position: [xPos, 0, -2.5] as [number, number, number], rotationY: ci === 0 ? 180 : 195 },
        clips: [
          {
            clip: clipName,
            startSec: 0,
            endSec: beat.durationSec,
            speed: 1,
            blendIn: 0.15,
            blendOut: 0.1,
            targetPosition: clipName === 'walk' ? ([xPos, 0, -0.5] as [number, number, number]) : undefined,
          },
        ],
        expressions: [
          {
            atSec: 0,
            face:
              beat.act === 'twist'
                ? 'shocked'
                : beat.act === 'payoff'
                  ? 'deadpan'
                  : beat.act === 'conflict'
                    ? 'smirk'
                    : 'neutral',
          },
        ],
        lookTargets: [],
      };
    });

    const cam = buildCameraKeyframesForBeat(beat.shotType, 0, beat.durationSec, [0, 0, -2.5]);
    const rawSceneObj = SceneSchema.parse({
      schemaVersion: '1.0.0',
      sceneId: beat.sceneId,
      seed: seed + idx * 17,
      fps,
      durationSec: beat.durationSec,
      environment: {
        preset: beat.location,
        dimensions:
          beat.location === 'school-hallway'
            ? { width: 10, height: 11, depth: 44 }
            : beat.location === 'street' || beat.location === 'park-outdoor'
              ? { width: 28, height: 18, depth: 44 }
              : { width: 24, height: 12, depth: 24 },
        floorY: 0,
        removableWalls: ['wall_south'],
        modules:
          beat.location === 'school-hallway'
            ? [
                { type: 'locker-bay', count: 5, side: 'west', color: '#456896', startZ: -14 },
                { type: 'locker-bay', count: 5, side: 'east', color: '#456896', startZ: -14 },
              ]
            : [],
      },
      lighting: {
        preset: beat.lighting,
        exposure: 1.04,
      },
      actors,
      props:
        beat.location === 'school-hallway'
          ? [
              { propId: 'locker-14', type: 'hero-locker', position: [-3.75, 0, -2.5], rotationY: 90, color: '#d9534f', interactive: true },
              { propId: 'hero-pencil', type: 'pencil', position: [-1.4, 0.14, -1.6], rotationY: 32, scale: 1.1, interactive: true },
            ]
          : [],
      shots: [
        {
          id: `shot-${String(idx + 1).padStart(2, '0')}`,
          startSec: 0,
          endSec: beat.durationSec,
          type: beat.shotType,
          fov: cam.fov,
          easing: cam.easing,
          positionKeyframes: cam.positionKeyframes,
          targetKeyframes: cam.targetKeyframes,
          shakeIntensity: beat.act === 'twist' ? 0.25 : 0.04,
          transitionOut: beat.transition,
        },
      ],
      audioCues: [],
    });

    // Direct scene with Cinematic Director (blocking, lookTargets, mood lighting, coverage)
    const hasRevealProp = rawSceneObj.props.some((p) => p.interactive);
    const { directedScene } = directScene(rawSceneObj, {
      genre: story.genre,
      coveragePattern: inferCoveragePattern(story.genre, rawSceneObj.actors.length, hasRevealProp, beat.act),
      aspect: aspectRatio === '16:9' ? 16 / 9 : aspectRatio === '1:1' ? 1 : 9 / 16,
      reblockActors: true,
    });
    const { refinedScene } = critiqueAndRefineScene(directedScene, undefined, {
      aspect: aspectRatio === '16:9' ? 16 / 9 : aspectRatio === '1:1' ? 1 : 9 / 16,
    });

    writeJsonFile(path.join(rootDir, sceneRef), refinedScene);

    for (const d of beat.dialogue) {
      const start = Number((globalCursor + 0.25).toFixed(3));
      const end = Number(Math.min(globalCursor + beat.durationSec - 0.15, start + (d.durationSec ?? 2.2)).toFixed(3));
      const entry = {
        lineId: d.lineId,
        sceneId: beat.sceneId,
        startSec: start,
        endSec: Math.max(start + 0.6, end),
        text: d.text,
        direction: d.emotion,
        audioPath: `audio/tts/${d.lineId}.wav`,
        isPlaceholder: true,
      };
      if (d.speakerId === 'narrator') {
        voSegments.push(entry);
      } else {
        dlgLines.push({ ...entry, speakerId: d.speakerId });
      }
    }
    globalCursor += beat.durationSec;
  });

  writeJsonFile(path.join(rootDir, 'audio/voiceover.json'), {
    schemaVersion: '1.0.0',
    narratorId: 'narrator',
    language: 'en-US',
    targetLoudnessLufs: -15,
    pronunciationDictionary: {},
    segments: voSegments,
  });

  writeJsonFile(path.join(rootDir, 'audio/dialogue.json'), {
    schemaVersion: '1.0.0',
    language: 'en-US',
    castingSheet: [
      { speakerId: 'maya', characterRef: 'characters/maya.json', profile: 'curious, upbeat', voiceSource: 'tts-adapter-or-imported' },
      { speakerId: 'devon', characterRef: 'characters/devon.json', profile: 'playful, dry humor', voiceSource: 'tts-adapter-or-imported' },
    ],
    lines: dlgLines,
  });

  writeJsonFile(path.join(rootDir, 'audio/mix.json'), {
    schemaVersion: '1.0.0',
    sampleRate: 48000,
    channels: 2,
    masterTarget: { integratedLufs: -15, truePeakDbtp: -1, lra: 9 },
    ducking: { enabled: true, duckDbUnderSpeech: -12, attackMs: 40, releaseMs: 320 },
    stems: {},
    musicCues: [],
    sfxCues: [],
    ambienceCues: [],
  });

  const assetManifest = AssetManifestSchema.parse({
    schemaVersion: '1.0.0',
    projectId: slug,
    policy: { blockUnknownLicenses: true, requireVoiceConsent: true },
    assets: [
      {
        assetId: 'rig-procedural',
        type: 'procedural-geometry',
        path: 'src/engine/characters/characterBuilder.ts',
        license: 'original-procedural',
        author: 'BLOCKFRAME Ultimate',
        sha256: 'procedural-runtime',
      },
      {
        assetId: 'world-procedural',
        type: 'procedural-geometry',
        path: 'src/engine/world/environmentBuilder.ts',
        license: 'original-procedural',
        author: 'BLOCKFRAME Ultimate',
        sha256: 'procedural-runtime',
      },
    ],
  });
  writeJsonFile(path.join(rootDir, 'asset-manifest.json'), assetManifest);

  const previewRes = aspectRatio === '16:9' ? '1920x1080' : aspectRatio === '1:1' ? '1080x1080' : '1080x1920';
  const projectManifest: ProjectManifest = ProjectSchema.parse({
    schemaVersion: '2.0.0',
    projectId: slug,
    title: story.title,
    seed,
    aspectRatio,
    fps,
    previewResolution: previewRes,
    finalResolution: previewRes,
    durationSec: Number(globalCursor.toFixed(2)),
    renderer: { primary: 'ChromeWebGL2', engine: 'three-webgl2', optionalFallback: 'Remotion' },
    rigDefault,
    language: 'en-US',
    storyRef: 'story.json',
    storyboardRef: 'storyboard.json',
    characters: ['characters/maya.json', 'characters/devon.json'],
    scenes: sceneRefs,
    audio: {
      voiceoverRef: 'audio/voiceover.json',
      dialogueRef: 'audio/dialogue.json',
      mixRef: 'audio/mix.json',
      masterWav: 'audio/processed/master.wav',
    },
    subtitles: {
      srt: 'subtitles/captions.srt',
      vtt: 'subtitles/captions.vtt',
      burnIn: true,
    },
    assetManifestRef: 'asset-manifest.json',
  });
  const projectPath = path.join(rootDir, 'project.json');
  writeJsonFile(projectPath, projectManifest);

  return loadProject(projectPath);
}

export function loadProject(projectJsonPath: string): LoadedProject {
  const absProjectPath = path.resolve(projectJsonPath);
  if (!fs.existsSync(absProjectPath)) {
    throw new Error(`Project file not found: ${absProjectPath}`);
  }
  const rootDir = path.dirname(absProjectPath);
  const project = ProjectSchema.parse(readJsonFile(absProjectPath));

  const loaded: LoadedProject = {
    rootDir,
    projectPath: absProjectPath,
    project,
    characters: new Map<string, CharacterSpec>(),
    scenes: [],
  };

  if (project.storyRef) {
    const p = resolveSafePath(rootDir, project.storyRef);
    if (fs.existsSync(p)) loaded.story = StorySchema.parse(readJsonFile(p));
  }
  if (project.storyboardRef) {
    const p = resolveSafePath(rootDir, project.storyboardRef);
    if (fs.existsSync(p)) loaded.storyboard = StoryboardSchema.parse(readJsonFile(p));
  }
  for (const chRef of project.characters) {
    const p = resolveSafePath(rootDir, chRef);
    if (fs.existsSync(p)) {
      const ch = CharacterSchema.parse(readJsonFile(p));
      loaded.characters.set(ch.characterId, ch);
    }
  }
  for (const scRef of project.scenes) {
    const p = resolveSafePath(rootDir, scRef);
    if (fs.existsSync(p)) {
      loaded.scenes.push(SceneSchema.parse(readJsonFile(p)) as SceneSpec);
    }
  }
  if (project.audio?.voiceoverRef) {
    const p = resolveSafePath(rootDir, project.audio.voiceoverRef);
    if (fs.existsSync(p)) loaded.voiceover = VoiceoverManifestSchema.parse(readJsonFile(p));
  }
  if (project.audio?.dialogueRef) {
    const p = resolveSafePath(rootDir, project.audio.dialogueRef);
    if (fs.existsSync(p)) loaded.dialogue = DialogueManifestSchema.parse(readJsonFile(p));
  }
  if (project.audio?.mixRef) {
    const p = resolveSafePath(rootDir, project.audio.mixRef);
    if (fs.existsSync(p)) loaded.audioMix = AudioMixSchema.parse(readJsonFile(p));
  }
  if (project.assetManifestRef) {
    const p = resolveSafePath(rootDir, project.assetManifestRef);
    if (fs.existsSync(p)) loaded.assetManifest = AssetManifestSchema.parse(readJsonFile(p));
  }

  return loaded;
}

export function buildProjectSubtitles(loaded: LoadedProject): {
  cues: SubtitleCue[];
  srtPath: string;
  vttPath: string;
} {
  const entries: Array<{ startSec: number; endSec: number; speaker?: string; text: string; isNarration: boolean }> = [];
  for (const seg of loaded.voiceover?.segments ?? []) {
    entries.push({ startSec: seg.startSec, endSec: seg.endSec, speaker: 'Narrator', text: seg.text, isNarration: true });
  }
  for (const line of loaded.dialogue?.lines ?? []) {
    const displayName = loaded.characters.get(line.speakerId)?.displayName ?? line.speakerId;
    entries.push({ startSec: line.startSec, endSec: line.endSec, speaker: displayName, text: line.text, isNarration: false });
  }
  const cues = buildSubtitleCues(entries);
  const srtPath = resolveSafePath(loaded.rootDir, loaded.project.subtitles?.srt ?? 'subtitles/captions.srt');
  const vttPath = resolveSafePath(loaded.rootDir, loaded.project.subtitles?.vtt ?? 'subtitles/captions.vtt');
  writeSubtitleFiles(cues, srtPath, vttPath);
  return { cues, srtPath, vttPath };
}

export async function buildProjectAudio(
  loaded: LoadedProject,
  opts?: { ttsProvider?: string; synthesizeMusicAndFoley?: boolean }
): Promise<{ masterWavPath: string; speechCount: number; usedPlaceholderVoice: boolean }> {
  const rawDir = path.join(loaded.rootDir, 'audio/raw');
  const ttsDir = ensureDir(path.join(loaded.rootDir, 'audio/tts'));
  const sfxDir = ensureDir(path.join(loaded.rootDir, 'audio/sfx'));
  const musicDir = ensureDir(path.join(loaded.rootDir, 'audio/music'));
  const cacheDir = ensureDir(path.join(loaded.rootDir, '.cache/tts'));
  const adapter = createTtsAdapter(opts?.ttsProvider, rawDir);

  const tracks: AudioMixTrack[] = [];
  let speechCount = 0;
  let usedPlaceholderVoice = false;

  for (const seg of loaded.voiceover?.segments ?? []) {
    const outWav = path.join(ttsDir, `${seg.lineId}.wav`);
    const res = await synthesizeWithCache(adapter, {
      lineId: seg.lineId,
      speakerId: 'narrator',
      text: seg.text,
      voiceProfile: { speakerId: 'narrator', providerVoiceId: 'default' },
      outputWavPath: outWav,
      pronunciationDictionary: loaded.voiceover?.pronunciationDictionary,
      cacheDir,
    });
    if (res.isPlaceholder) usedPlaceholderVoice = true;
    tracks.push({ id: seg.lineId, filePath: outWav, startSec: seg.startSec, gainDb: 0, role: 'speech' });
    speechCount++;
  }

  for (const line of loaded.dialogue?.lines ?? []) {
    const outWav = path.join(ttsDir, `${line.lineId}.wav`);
    const res = await synthesizeWithCache(adapter, {
      lineId: line.lineId,
      speakerId: line.speakerId,
      text: line.text,
      voiceProfile: { speakerId: line.speakerId, providerVoiceId: 'default' },
      outputWavPath: outWav,
      pronunciationDictionary: loaded.voiceover?.pronunciationDictionary,
      cacheDir,
    });
    if (res.isPlaceholder) usedPlaceholderVoice = true;
    tracks.push({ id: line.lineId, filePath: outWav, startSec: line.startSec, gainDb: 0, role: 'speech' });
    speechCount++;
  }

  if (opts?.synthesizeMusicAndFoley !== false) {
    const musicPath = path.join(musicDir, 'mystery_bed.wav');
    synthesizeProceduralAudio('mystery_music_bed', musicPath, loaded.project.durationSec);
    tracks.push({ id: 'music_bed', filePath: musicPath, startSec: 0, gainDb: -16, role: 'music', fadeInSec: 0.4 });

    const ambPath = path.join(sfxDir, 'hallway_ambience.wav');
    synthesizeProceduralAudio('ambient_hallway', ambPath, loaded.project.durationSec);
    tracks.push({ id: 'ambience', filePath: ambPath, startSec: 0, gainDb: -22, role: 'ambience', fadeInSec: 0.5 });

    // Place scene-declared audio cues using procedural foley when available
    let globalOffset = 0;
    for (const scene of loaded.scenes) {
      for (const cue of scene.audioCues ?? []) {
        const refPath = resolveSafePath(loaded.rootDir, cue.sfxRef);
        if (!fs.existsSync(refPath)) {
          const base = path.basename(cue.sfxRef, path.extname(cue.sfxRef));
          const kind =
            base.includes('creak')
              ? 'locker_creak'
              : base.includes('pencil')
                ? 'pencil_roll'
                : base.includes('sting')
                  ? 'comedy_sting'
                  : base.includes('chime')
                    ? 'soft_chime'
                    : base.includes('foot')
                      ? 'footstep_tile'
                      : base.includes('ping')
                        ? 'tension_ping'
                        : 'locker_rattle';
          synthesizeProceduralAudio(kind, refPath);
        }
        tracks.push({ id: cue.id, filePath: refPath, startSec: globalOffset + cue.atSec, gainDb: cue.gainDb, role: 'sfx' });
      }
      globalOffset += scene.durationSec;
    }
  }

  const masterWavPath = resolveSafePath(loaded.rootDir, loaded.project.audio?.masterWav ?? 'audio/processed/master.wav');
  mixAudioTimeline(tracks, loaded.project.durationSec, masterWavPath, {
    duckUnderSpeech: loaded.audioMix?.ducking?.enabled ?? true,
    targetLufs: loaded.audioMix?.masterTarget?.integratedLufs ?? -15,
    truePeakDbtp: loaded.audioMix?.masterTarget?.truePeakDbtp ?? -1,
  });

  // Update master hash metadata if asset-manifest exists
  if (loaded.assetManifest) {
    const hash = crypto.createHash('sha256').update(fs.readFileSync(masterWavPath)).digest('hex');
    const rel = path.relative(loaded.rootDir, masterWavPath).replace(/\\/g, '/');
    const existing = loaded.assetManifest.assets.find((a) => a.assetId === 'audio-master-wav');
    if (existing) {
      existing.sha256 = hash;
    } else {
      loaded.assetManifest.assets.push({
        assetId: 'audio-master-wav',
        type: 'audio-mix',
        path: rel,
        license: 'original-procedural',
        author: 'BLOCKFRAME Audio Engine',
        sha256: hash,
      });
    }
    writeJsonFile(resolveSafePath(loaded.rootDir, loaded.project.assetManifestRef ?? 'asset-manifest.json'), loaded.assetManifest);
  }

  return { masterWavPath, speechCount, usedPlaceholderVoice };
}

export async function renderProjectPipeline(
  projectJsonPath: string,
  opts?: {
    resolution?: string;
    quality?: QualityTier;
    resume?: boolean;
    ttsProvider?: string;
    maxFrames?: number;
    outputFileName?: string;
    burnSubtitles?: boolean;
    onProgress?: (frame: number, total: number) => void;
  }
): Promise<{ renderResult: ChromeRenderResult; qaReport: QaReport }> {
  const loaded = loadProject(projectJsonPath);
  const { cues } = buildProjectSubtitles(loaded);
  const audioInfo = await buildProjectAudio(loaded, { ttsProvider: opts?.ttsProvider });

  const outMp4 = path.join(loaded.rootDir, 'renders', opts?.outputFileName ?? 'final.mp4');
  const renderResult = await renderProjectWithChrome({
    loaded,
    outputMp4Path: outMp4,
    audioWavPath: audioInfo.masterWavPath,
    subtitles: cues,
    burnSubtitles: opts?.burnSubtitles ?? loaded.project.subtitles?.burnIn ?? true,
    resolution: opts?.resolution ?? loaded.project.previewResolution,
    quality: opts?.quality ?? 'preview',
    resume: opts?.resume,
    maxFrames: opts?.maxFrames,
    onProgress: opts?.onProgress,
  });

  const qaReport = runProjectQa(loaded, {
    mp4Path: outMp4,
    reportOutPath: path.join(loaded.rootDir, 'reports/qc-report.json'),
  });

  writeJsonFile(path.join(loaded.rootDir, 'reports/render-report.json'), {
    projectId: loaded.project.projectId,
    rendererBackend: renderResult.rendererBackend,
    outputMp4Path: renderResult.outputMp4Path,
    resolution: `${renderResult.width}x${renderResult.height}`,
    fps: renderResult.fps,
    totalFrames: renderResult.totalFrames,
    framesRendered: renderResult.framesRendered,
    framesSkippedResume: renderResult.framesSkippedResume,
    usedPlaceholderVoice: audioInfo.usedPlaceholderVoice,
    validation: renderResult.validation,
    qaPassed: qaReport.passed,
    generatedAt: new Date().toISOString(),
  });

  return { renderResult, qaReport };
}
