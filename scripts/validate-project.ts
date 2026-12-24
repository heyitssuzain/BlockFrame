import fs from 'node:fs';
import path from 'node:path';

interface ProjectManifest {
  schemaVersion?: string;
  projectId?: string;
  seed?: number;
  fps?: number;
  durationSec?: number;
  aspectRatio?: string;
  storyboardRef?: string;
  scenes?: string[];
  characters?: string[];
  assetManifestRef?: string;
}

function fail(message: string): never {
  console.error(`[validate-project] FAIL: ${message}`);
  process.exit(1);
}

function isSafeRelative(baseDir: string, relPath: string): { safe: boolean; fullPath: string } {
  const fullPath = path.resolve(baseDir, relPath);
  const rel = path.relative(baseDir, fullPath);
  const safe = rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
  return { safe, fullPath };
}

const args = process.argv.slice(2);
const strict = args.includes('--strict');
const inputPath = args.find((a) => !a.startsWith('--'));
if (!inputPath) {
  fail('Usage: npx tsx scripts/validate-project.ts <path/to/project.json> [--strict]');
}

const resolvedPath = path.resolve(inputPath);
if (!fs.existsSync(resolvedPath)) {
  fail(`Project file not found: ${resolvedPath}`);
}

let project: ProjectManifest;
try {
  project = JSON.parse(fs.readFileSync(resolvedPath, 'utf8')) as ProjectManifest;
} catch (err) {
  fail(`Invalid JSON in project.json: ${err instanceof Error ? err.message : String(err)}`);
}

const errors: string[] = [];
const warnings: string[] = [];
const baseDir = path.dirname(resolvedPath);

if (!project.schemaVersion) errors.push('Missing required field: schemaVersion');
if (!project.projectId) errors.push('Missing required field: projectId');
if (project.seed !== undefined && (!Number.isInteger(project.seed) || project.seed < 0)) {
  errors.push('seed must be a non-negative integer.');
}
if (project.fps !== 24 && project.fps !== 30 && project.fps !== 60) {
  errors.push(`Unsupported fps "${String(project.fps)}". Expected 24, 30, or 60.`);
}
if (typeof project.durationSec !== 'number' || !Number.isFinite(project.durationSec) || project.durationSec <= 0) {
  errors.push('durationSec must be a finite positive number.');
}
if (!Array.isArray(project.scenes) || project.scenes.length === 0) {
  errors.push('scenes must be a non-empty array of relative JSON paths.');
}
if (!Array.isArray(project.characters) || project.characters.length === 0) {
  warnings.push('No character references listed in project.characters.');
}

const reportMissing = (msg: string) => {
  if (strict) errors.push(msg);
  else warnings.push(msg);
};

if (project.storyboardRef) {
  const { safe, fullPath } = isSafeRelative(baseDir, project.storyboardRef);
  if (!safe) errors.push(`Unsafe storyboardRef escapes project root: ${project.storyboardRef}`);
  else if (!fs.existsSync(fullPath)) errors.push(`Missing storyboardRef: ${project.storyboardRef}`);
  else {
    const sb = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as {
      totalDurationSec?: number;
      shots?: Array<{ shotId: string; startSec: number; endSec: number }>;
    };
    const shots = sb.shots ?? [];
    for (let i = 0; i < shots.length; i++) {
      const s = shots[i];
      if (s.startSec >= s.endSec) errors.push(`Storyboard shot ${s.shotId}: startSec must be < endSec.`);
      if (i > 0 && s.startSec < shots[i - 1].endSec - 0.001) {
        errors.push(`Storyboard shot ${s.shotId}: overlaps previous shot.`);
      }
    }
    if (typeof sb.totalDurationSec === 'number' && typeof project.durationSec === 'number') {
      if (Math.abs(sb.totalDurationSec - project.durationSec) > 0.1) {
        warnings.push(`Storyboard totalDurationSec (${sb.totalDurationSec}s) differs from project.durationSec (${project.durationSec}s).`);
      }
    }
  }
}

const knownCharacterIds = new Set<string>();
for (const charRef of project.characters ?? []) {
  const { safe, fullPath } = isSafeRelative(baseDir, charRef);
  if (!safe) {
    errors.push(`Unsafe character path escapes project root: ${charRef}`);
    continue;
  }
  if (!fs.existsSync(fullPath)) {
    reportMissing(`Character file missing: ${charRef}`);
    continue;
  }
  const ch = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as { characterId?: string; rig?: string };
  if (!ch.characterId) errors.push(`Character ${charRef} is missing characterId.`);
  else knownCharacterIds.add(ch.characterId);
  if (ch.rig && ch.rig !== 'R6' && ch.rig !== 'R15') {
    errors.push(`Character ${charRef} has unsupported rig "${ch.rig}". Expected R6 or R15.`);
  }
}

let sceneDurationSum = 0;
for (const sceneRef of project.scenes ?? []) {
  const { safe, fullPath } = isSafeRelative(baseDir, sceneRef);
  if (!safe) {
    errors.push(`Unsafe scene path escapes project root: ${sceneRef}`);
    continue;
  }
  if (!fs.existsSync(fullPath)) {
    reportMissing(`Scene file missing: ${sceneRef}`);
    continue;
  }
  const scene = JSON.parse(fs.readFileSync(fullPath, 'utf8')) as {
    sceneId?: string;
    durationSec?: number;
    actors?: Array<{ actorId: string; rig?: string; characterRef?: string }>;
    shots?: Array<{ id: string; startSec: number; endSec: number }>;
  };
  if (typeof scene.durationSec === 'number' && scene.durationSec > 0) {
    sceneDurationSum += scene.durationSec;
  } else {
    errors.push(`Scene ${sceneRef}: invalid durationSec.`);
  }
  for (const actor of scene.actors ?? []) {
    if (actor.rig && actor.rig !== 'R6' && actor.rig !== 'R15') {
      errors.push(`Scene ${sceneRef} actor ${actor.actorId}: unsupported rig "${actor.rig}".`);
    }
    if (actor.characterRef) {
      const charCheck = isSafeRelative(baseDir, actor.characterRef);
      if (!charCheck.safe) errors.push(`Scene ${sceneRef} actor ${actor.actorId}: unsafe characterRef ${actor.characterRef}`);
      else if (!fs.existsSync(charCheck.fullPath)) reportMissing(`Scene ${sceneRef} actor ${actor.actorId}: missing characterRef ${actor.characterRef}`);
    }
  }
  const shots = scene.shots ?? [];
  for (let i = 0; i < shots.length; i++) {
    const shot = shots[i];
    if (shot.startSec >= shot.endSec) {
      errors.push(`Scene ${sceneRef} shot ${shot.id}: startSec must be < endSec.`);
    }
    if (i > 0 && shot.startSec < shots[i - 1].endSec - 0.001) {
      errors.push(`Scene ${sceneRef} shot ${shot.id}: overlaps previous shot.`);
    }
    if (typeof scene.durationSec === 'number' && shot.endSec > scene.durationSec + 0.05) {
      errors.push(`Scene ${sceneRef} shot ${shot.id}: ends at ${shot.endSec}s past scene duration ${scene.durationSec}s.`);
    }
  }
}

if (sceneDurationSum > 0 && typeof project.durationSec === 'number' && Math.abs(sceneDurationSum - project.durationSec) > 0.25) {
  warnings.push(`Sum of loaded scene durations (${sceneDurationSum.toFixed(2)}s) differs from project.durationSec (${project.durationSec}s).`);
}

if (project.assetManifestRef) {
  const { safe, fullPath } = isSafeRelative(baseDir, project.assetManifestRef);
  if (!safe) errors.push(`Unsafe assetManifestRef escapes project root: ${project.assetManifestRef}`);
  else if (!fs.existsSync(fullPath)) reportMissing(`Missing assetManifestRef: ${project.assetManifestRef}`);
}

for (const w of warnings) console.warn(`[validate-project] WARN: ${w}`);
if (errors.length > 0) {
  for (const e of errors) console.error(`[validate-project] ERROR: ${e}`);
  process.exit(1);
}

console.log(
  `[validate-project] OK: ${project.projectId} (${project.aspectRatio ?? '9:16'} @ ${project.fps} FPS, ${project.durationSec}s, ${warnings.length} warnings)`
);
