import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildProjectSubtitles,
  createProjectFromPrompt,
  loadProject,
} from '../src/orchestrator/projectOrchestrator.js';
import { runProjectQa } from '../src/engine/qa/qaEngine.js';

describe('Project Orchestrator & QA Engine', () => {
  it('creates, loads, validates, and builds subtitles for a new project from a prompt', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bf-proj-'));
    try {
      const created = createProjectFromPrompt({
        prompt: 'A funny school hallway mystery about a vanishing notebook',
        outDir: tmpDir,
        durationSec: 42,
        rigDefault: 'R15',
      });
      expect(fs.existsSync(created.projectPath)).toBe(true);
      expect(created.characters.size).toBe(2);
      expect(created.scenes.length).toBeGreaterThanOrEqual(6);

      const reloaded = loadProject(created.projectPath);
      const subRes = buildProjectSubtitles(reloaded);
      expect(subRes.cues.length).toBeGreaterThan(0);
      expect(fs.existsSync(subRes.srtPath)).toBe(true);
      expect(fs.existsSync(subRes.vttPath)).toBe(true);

      const qa = runProjectQa(reloaded);
      expect(qa.passed).toBe(true);
      expect(qa.errorCount).toBe(0);
      expect(qa.checks.characters.passed).toBe(true);
      expect(qa.checks.scenes.passed).toBe(true);
      expect(qa.checks.story.passed).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('loads and passes QA on the upgraded examples/locker-mystery project', () => {
    const projectPath = path.resolve('examples/locker-mystery/project.json');
    const loaded = loadProject(projectPath);
    const qa = runProjectQa(loaded);
    expect(qa.passed).toBe(true);
    expect(qa.errorCount).toBe(0);
    expect(loaded.scenes.length).toBe(2);
  });
});
