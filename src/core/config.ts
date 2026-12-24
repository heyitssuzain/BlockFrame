import fs from 'node:fs';

/**
 * Environment-driven runtime configuration.
 * Never prints, logs, or writes secret values into project manifests.
 */

export interface RuntimeConfig {
  ttsProvider: 'imported' | 'local-guide' | 'local-sapi' | 'openai' | 'elevenlabs' | 'gemini';
  ttsTimeoutMs: number;
  hasTtsApiKey: boolean;
  aiProvider: 'local' | 'openai' | 'gemini' | 'anthropic';
  aiModel?: string;
  hasAiApiKey: boolean;
  chromePath: string | null;
  forceSwiftShader: boolean;
}

const CHROME_CANDIDATES_WIN = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
];

const CHROME_CANDIDATES_POSIX = [
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
];

export function detectBrowserExecutable(): string | null {
  const override = process.env.BLOCKFRAME_CHROME_PATH;
  if (override && fs.existsSync(override)) {
    return override;
  }
  const candidates = process.platform === 'win32' ? CHROME_CANDIDATES_WIN : CHROME_CANDIDATES_POSIX;
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

export function loadRuntimeConfig(): RuntimeConfig {
  const rawTts = (process.env.TTS_PROVIDER ?? 'local-guide').toLowerCase();
  const ttsProvider = (
    ['imported', 'local-guide', 'local-sapi', 'openai', 'elevenlabs', 'gemini'].includes(rawTts)
      ? rawTts
      : 'local-guide'
  ) as RuntimeConfig['ttsProvider'];

  const rawAi = (process.env.AI_PROVIDER ?? 'local').toLowerCase();
  const aiProvider = (
    ['local', 'openai', 'gemini', 'anthropic'].includes(rawAi) ? rawAi : 'local'
  ) as RuntimeConfig['aiProvider'];

  const hasTtsApiKey = Boolean(
    process.env.TTS_API_KEY ||
      process.env.OPENAI_API_KEY ||
      process.env.ELEVENLABS_API_KEY ||
      process.env.GEMINI_API_KEY
  );
  const hasAiApiKey = Boolean(
    process.env.AI_API_KEY ||
      process.env.OPENAI_API_KEY ||
      process.env.GEMINI_API_KEY ||
      process.env.ANTHROPIC_API_KEY
  );

  const timeoutRaw = Number(process.env.TTS_TIMEOUT_MS ?? 20000);
  return {
    ttsProvider,
    ttsTimeoutMs: Number.isFinite(timeoutRaw) && timeoutRaw >= 1000 ? timeoutRaw : 20000,
    hasTtsApiKey,
    aiProvider,
    aiModel: process.env.AI_MODEL || undefined,
    hasAiApiKey,
    chromePath: detectBrowserExecutable(),
    forceSwiftShader: (process.env.BLOCKFRAME_FORCE_SWIFTSHADER ?? '').toLowerCase() === 'true',
  };
}

export function getEnvSecretStatus(): Record<string, boolean> {
  return {
    TTS_API_KEY: Boolean(process.env.TTS_API_KEY),
    OPENAI_API_KEY: Boolean(process.env.OPENAI_API_KEY),
    ELEVENLABS_API_KEY: Boolean(process.env.ELEVENLABS_API_KEY),
    GEMINI_API_KEY: Boolean(process.env.GEMINI_API_KEY),
    ANTHROPIC_API_KEY: Boolean(process.env.ANTHROPIC_API_KEY),
    AI_API_KEY: Boolean(process.env.AI_API_KEY),
  };
}
