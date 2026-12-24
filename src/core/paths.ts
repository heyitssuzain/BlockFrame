import path from 'node:path';
import fs from 'node:fs';

/**
 * Safe file-path helpers enforcing project-root containment
 * and POSIX slash normalization inside JSON manifests.
 */

export function toPosixPath(p: string): string {
  return p.replace(/\\/g, '/');
}

export function sanitizeSlug(input: string, fallback = 'project'): string {
  const slug = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return slug || fallback;
}

export function isInsideRoot(rootDir: string, candidatePath: string): boolean {
  const absRoot = path.resolve(rootDir);
  const absCandidate = path.resolve(candidatePath);
  const rel = path.relative(absRoot, absCandidate);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

export function resolveSafePath(rootDir: string, relativePath: string): string {
  if (!relativePath || typeof relativePath !== 'string') {
    throw new Error('Path must be a non-empty string.');
  }
  if (relativePath.includes('\0')) {
    throw new Error('Path must not contain null bytes.');
  }
  if (path.isAbsolute(relativePath) || /^[A-Za-z]:/.test(relativePath)) {
    throw new Error(`Absolute paths are not allowed in manifests: "${relativePath}"`);
  }
  const absRoot = path.resolve(rootDir);
  const resolved = path.resolve(absRoot, relativePath);
  if (!isInsideRoot(absRoot, resolved)) {
    throw new Error(`Path traversal rejected: "${relativePath}" escapes "${absRoot}"`);
  }
  return resolved;
}

export function ensureDir(dirPath: string): string {
  const abs = path.resolve(dirPath);
  fs.mkdirSync(abs, { recursive: true });
  return abs;
}

export function readJsonFile<T = unknown>(filePath: string): T {
  const raw = fs.readFileSync(filePath, 'utf8');
  return JSON.parse(raw) as T;
}

export function writeJsonFile(filePath: string, data: unknown): void {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}
