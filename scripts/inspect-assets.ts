import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

interface AssetEntry {
  assetId: string;
  type: string;
  path: string;
  license: string;
  author?: string;
  sha256?: string;
  consentConfirmed?: boolean;
}

interface AssetManifest {
  projectId?: string;
  policy?: {
    blockUnknownLicenses?: boolean;
    requireVoiceConsent?: boolean;
  };
  assets?: AssetEntry[];
}

function isInsideRoot(root: string, target: string): boolean {
  const rel = path.relative(root, target);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel);
}

const inputArg = process.argv[2] ?? 'asset-manifest.json';
let manifestPath = path.resolve(inputArg);

if (!fs.existsSync(manifestPath)) {
  console.error(`[inspect-assets] FAIL: Manifest not found at ${manifestPath}`);
  process.exit(1);
}

let raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as AssetManifest & {
  assetManifestRef?: string;
  scenes?: string[];
};

// If a project.json was passed, follow its assetManifestRef explicitly instead of silently passing 0 assets.
if (!Array.isArray(raw.assets)) {
  if (raw.assetManifestRef) {
    const baseDir = path.dirname(manifestPath);
    const redirected = path.resolve(baseDir, raw.assetManifestRef);
    if (!isInsideRoot(baseDir, redirected)) {
      console.error(`[inspect-assets] FAIL: Unsafe assetManifestRef escapes project directory: ${raw.assetManifestRef}`);
      process.exit(1);
    }
    if (!fs.existsSync(redirected)) {
      console.error(`[inspect-assets] FAIL: Referenced asset manifest not found: ${raw.assetManifestRef}`);
      process.exit(1);
    }
    manifestPath = redirected;
    raw = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as AssetManifest & {
      assetManifestRef?: string;
      scenes?: string[];
    };
  } else {
    console.error(`[inspect-assets] FAIL: File ${manifestPath} is not an asset manifest (missing "assets" array and "assetManifestRef"). Pass asset-manifest.json.`);
    process.exit(1);
  }
}

const baseDir = path.dirname(manifestPath);
const assets = raw.assets ?? [];
const errors: string[] = [];
const warnings: string[] = [];

for (const asset of assets) {
  const license = (asset.license ?? '').trim().toUpperCase();
  if (!license || license === 'UNKNOWN') {
    if (raw.policy?.blockUnknownLicenses !== false) {
      errors.push(`Asset ${asset.assetId} has UNKNOWN/missing license.`);
    }
  }
  if (asset.type === 'audio-voice' && raw.policy?.requireVoiceConsent && !asset.consentConfirmed) {
    errors.push(`Voice asset ${asset.assetId} is missing documented consentConfirmed=true.`);
  }
  if (!asset.path || typeof asset.path !== 'string') {
    errors.push(`Asset ${asset.assetId} is missing a valid relative path.`);
    continue;
  }
  if (asset.sha256 === 'procedural-runtime') {
    console.log(`[inspect-assets] PROCEDURAL ${asset.assetId}: ${asset.path} (${asset.license})`);
    continue;
  }

  const target = path.resolve(baseDir, asset.path);
  if (!isInsideRoot(baseDir, target)) {
    errors.push(`Asset ${asset.assetId} path escapes project root: ${asset.path}`);
    continue;
  }
  if (!fs.existsSync(target)) {
    errors.push(`Missing asset file on disk: ${asset.path}`);
    continue;
  }
  const digest = crypto.createHash('sha256').update(fs.readFileSync(target)).digest('hex');
  if (
    asset.sha256 &&
    /^[a-f0-9]{64}$/i.test(asset.sha256) &&
    asset.sha256.toLowerCase() !== digest.toLowerCase()
  ) {
    errors.push(`SHA-256 mismatch for ${asset.assetId}: expected ${asset.sha256.slice(0, 16)}..., got ${digest.slice(0, 16)}...`);
    continue;
  }
  if (!asset.sha256 || asset.sha256 === 'pending-inspect-assets') {
    warnings.push(`Asset ${asset.assetId} has unpinned sha256; computed ${digest}.`);
  }
  console.log(`[inspect-assets] HASH ${asset.assetId}: ${digest.slice(0, 16)}... (${asset.license})`);
}

for (const w of warnings) console.warn(`[inspect-assets] WARN: ${w}`);
if (errors.length > 0) {
  for (const err of errors) console.error(`[inspect-assets] ERROR: ${err}`);
  process.exit(1);
}

console.log(`[inspect-assets] OK: Verified ${assets.length} asset entries (${warnings.length} warnings).`);
