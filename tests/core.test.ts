import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { createSeededRng, hashSeed, randInt, randRange } from '../src/core/prng.js';
import { isInsideRoot, resolveSafePath, sanitizeSlug, toPosixPath } from '../src/core/paths.js';
import { redactSecrets } from '../src/core/logger.js';
import { ProjectSchema, SceneSchema } from '../src/core/schemas.js';

describe('core utilities & security', () => {
  it('produces deterministic seeded PRNG sequences', () => {
    const a = createSeededRng(4201, 'world');
    const b = createSeededRng(4201, 'world');
    const c = createSeededRng(9999, 'world');
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(hashSeed('maya')).toBe(hashSeed('maya'));
    expect(randRange(createSeededRng(7), 1, 5)).toBeGreaterThanOrEqual(1);
    expect(randInt(createSeededRng(7), 10, 20)).toBeLessThanOrEqual(20);
    expect(c()).not.toBe(createSeededRng(4201, 'world')());
  });

  it('prevents directory traversal and absolute manifest paths', () => {
    const root = path.resolve('/tmp/bf-root');
    expect(isInsideRoot(root, path.join(root, 'scenes/s01.json'))).toBe(true);
    expect(isInsideRoot(root, path.join(root, '../secret.txt'))).toBe(false);
    expect(() => resolveSafePath(root, '../secret.txt')).toThrow(/traversal/i);
    expect(() => resolveSafePath(root, '/etc/passwd')).toThrow(/Absolute/i);
    expect(() => resolveSafePath(root, 'C:\\Windows\\system32')).toThrow(/Absolute/i);
    expect(() => resolveSafePath(root, 'bad\0file.json')).toThrow(/null/i);
    expect(toPosixPath('a\\b\\c.json')).toBe('a/b/c.json');
    expect(sanitizeSlug('My Cool Short!!')).toBe('my-cool-short');
  });

  it('redacts secrets and API keys from logs', () => {
    const out = redactSecrets('Failed with sk-1234567890abcdefgh and OPENAI_API_KEY=mysecretvalue123');
    expect(out).not.toContain('sk-1234567890abcdefgh');
    expect(out).not.toContain('mysecretvalue123');
    expect(out).toContain('[REDACTED]');
  });

  it('validates ProjectSchema and SceneSchema strictly', () => {
    const proj = ProjectSchema.parse({
      projectId: 'test-short',
      title: 'Test Short',
      durationSec: 30,
      scenes: ['scenes/s01.json'],
    });
    expect(proj.fps).toBe(30);
    expect(proj.rigDefault).toBe('R6');

    expect(() =>
      SceneSchema.parse({
        sceneId: 'bad',
        durationSec: -5,
        environment: { preset: 'school-hallway' },
        lighting: { preset: 'school-interior' },
        shots: [],
      })
    ).toThrow();
  });
});
