import fs from 'node:fs';
import { resolveSafePath, writeJsonFile } from '../../core/paths.js';
import type { LoadedProject, ValidationIssue } from '../../core/types.js';
import { buildCharacterRig, validateCharacterRig } from '../characters/characterBuilder.js';
import { validateActorAnimationTimeline } from '../animation/animationEngine.js';
import { validateCameraTimeline } from '../camera/cameraEngine.js';
import { validateStoryContinuity } from '../story/storyEngine.js';
import { analyzeAudioFile } from '../audio/audioEngine.js';
import { validateRenderedMp4 } from '../render/renderEngine.js';

/**
 * Automated Quality Assurance Engine.
 * Runs real structural, rig-integrity, animation, camera, asset, audio, and render checks,
 * emitting a structured JSON QC report.
 */

export interface QaReport {
  projectId: string;
  checkedAt: string;
  passed: boolean;
  errorCount: number;
  warningCount: number;
  checks: Record<string, { passed: boolean; issues: ValidationIssue[] }>;
  audioSummary?: ReturnType<typeof analyzeAudioFile>;
  renderSummary?: ReturnType<typeof validateRenderedMp4>;
}

export function runProjectQa(
  loaded: LoadedProject,
  opts?: { mp4Path?: string; reportOutPath?: string }
): QaReport {
  const checks: QaReport['checks'] = {};

  // 1. Story continuity check
  const storyIssues: ValidationIssue[] = [];
  if (loaded.story) {
    const res = validateStoryContinuity(loaded.story, [...loaded.characters.keys()]);
    storyIssues.push(...res.issues);
  }
  checks.story = { passed: !storyIssues.some((i) => i.severity === 'error'), issues: storyIssues };

  // 2. Character R6/R15 rig integrity
  const rigIssues: ValidationIssue[] = [];
  for (const ch of loaded.characters.values()) {
    const built = buildCharacterRig(ch);
    const res = validateCharacterRig(built, ch.rig);
    for (const issue of res.issues) {
      rigIssues.push({ ...issue, location: `character:${ch.characterId}` });
    }
    built.dispose();
  }
  checks.characters = { passed: !rigIssues.some((i) => i.severity === 'error'), issues: rigIssues };

  // 3. Scene, animation & camera validation
  const sceneIssues: ValidationIssue[] = [];
  for (const scene of loaded.scenes) {
    const camRes = validateCameraTimeline(scene.shots, scene.durationSec);
    for (const i of camRes.issues) sceneIssues.push({ ...i, location: `scene:${scene.sceneId}` });
    for (const actor of scene.actors) {
      const animRes = validateActorAnimationTimeline(actor, scene.durationSec);
      for (const i of animRes.issues) sceneIssues.push({ ...i, location: `scene:${scene.sceneId}:${actor.actorId}` });
      if (actor.characterRef) {
        try {
          const p = resolveSafePath(loaded.rootDir, actor.characterRef);
          if (!fs.existsSync(p)) {
            sceneIssues.push({
              severity: 'error',
              code: 'MISSING_CHARACTER_REF',
              message: `Missing characterRef "${actor.characterRef}"`,
              location: `scene:${scene.sceneId}:${actor.actorId}`,
            });
          }
        } catch (err) {
          sceneIssues.push({
            severity: 'error',
            code: 'UNSAFE_PATH',
            message: err instanceof Error ? err.message : String(err),
            location: `scene:${scene.sceneId}:${actor.actorId}`,
          });
        }
      }
    }
  }
  checks.scenes = { passed: !sceneIssues.some((i) => i.severity === 'error'), issues: sceneIssues };

  // 4. Asset provenance check
  const assetIssues: ValidationIssue[] = [];
  if (loaded.assetManifest) {
    for (const asset of loaded.assetManifest.assets) {
      const lic = asset.license.trim().toUpperCase();
      if (!lic || lic === 'UNKNOWN') {
        assetIssues.push({
          severity: 'error',
          code: 'UNKNOWN_LICENSE',
          message: `Asset "${asset.assetId}" has UNKNOWN/missing license.`,
        });
      }
      if (asset.type === 'audio-voice' && loaded.assetManifest.policy.requireVoiceConsent && !asset.consentConfirmed) {
        assetIssues.push({
          severity: 'error',
          code: 'MISSING_VOICE_CONSENT',
          message: `Voice asset "${asset.assetId}" missing consentConfirmed=true.`,
        });
      }
      if (asset.sha256 !== 'procedural-runtime') {
        try {
          const full = resolveSafePath(loaded.rootDir, asset.path);
          if (!fs.existsSync(full)) {
            assetIssues.push({
              severity: 'error',
              code: 'MISSING_ASSET_FILE',
              message: `Missing asset file "${asset.path}".`,
            });
          }
        } catch (err) {
          assetIssues.push({
            severity: 'error',
            code: 'UNSAFE_ASSET_PATH',
            message: err instanceof Error ? err.message : String(err),
          });
        }
      }
    }
  } else {
    assetIssues.push({ severity: 'warning', code: 'NO_ASSET_MANIFEST', message: 'Project has no asset-manifest.json.' });
  }
  checks.assets = { passed: !assetIssues.some((i) => i.severity === 'error'), issues: assetIssues };

  // 5. Audio check
  const audioIssues: ValidationIssue[] = [];
  let audioSummary: ReturnType<typeof analyzeAudioFile> | undefined;
  const masterRef = loaded.project.audio?.masterWav;
  if (masterRef) {
    try {
      const fullAudio = resolveSafePath(loaded.rootDir, masterRef);
      if (fs.existsSync(fullAudio)) {
        audioSummary = analyzeAudioFile(fullAudio);
        if (audioSummary.clippedSamples > 0) {
          audioIssues.push({
            severity: 'warning',
            code: 'AUDIO_CLIPPING',
            message: `Detected ${audioSummary.clippedSamples} clipped sample(s) in master audio.`,
          });
        }
      } else {
        audioIssues.push({ severity: 'warning', code: 'MISSING_MASTER_AUDIO', message: `Master audio not yet built: ${masterRef}` });
      }
    } catch (err) {
      audioIssues.push({ severity: 'error', code: 'UNSAFE_AUDIO_PATH', message: err instanceof Error ? err.message : String(err) });
    }
  }
  checks.audio = { passed: !audioIssues.some((i) => i.severity === 'error'), issues: audioIssues };

  // 6. Optional rendered MP4 verification
  let renderSummary: ReturnType<typeof validateRenderedMp4> | undefined;
  if (opts?.mp4Path) {
    renderSummary = validateRenderedMp4(opts.mp4Path, { expectedFps: loaded.project.fps });
    checks.render = {
      passed: renderSummary.passed,
      issues: [
        ...renderSummary.errors.map((m) => ({ severity: 'error' as const, code: 'RENDER_ERROR', message: m })),
        ...renderSummary.warnings.map((m) => ({ severity: 'warning' as const, code: 'RENDER_WARN', message: m })),
      ],
    };
  }

  const allIssues = Object.values(checks).flatMap((c) => c.issues);
  const errorCount = allIssues.filter((i) => i.severity === 'error').length;
  const warningCount = allIssues.filter((i) => i.severity === 'warning').length;

  const report: QaReport = {
    projectId: loaded.project.projectId,
    checkedAt: new Date().toISOString(),
    passed: errorCount === 0,
    errorCount,
    warningCount,
    checks,
    audioSummary,
    renderSummary,
  };

  if (opts?.reportOutPath) {
    writeJsonFile(opts.reportOutPath, report);
  }
  return report;
}
