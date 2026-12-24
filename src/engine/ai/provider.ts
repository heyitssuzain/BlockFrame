import { loadRuntimeConfig } from '../../core/config.js';
import { defaultLogger } from '../../core/logger.js';

/**
 * Provider-independent AI text/JSON generation interface.
 * Works fully offline via deterministic local fallback when no API key is configured.
 */

export interface AiPromptRequest {
  system: string;
  user: string;
  temperature?: number;
  maxTokens?: number;
}

export interface AiPromptResponse {
  text: string;
  provider: string;
  usedFallback: boolean;
}

export interface AiProviderAdapter {
  readonly id: string;
  isAvailable(): boolean;
  generate(req: AiPromptRequest): Promise<AiPromptResponse>;
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export class LocalFallbackAiAdapter implements AiProviderAdapter {
  readonly id = 'local';
  isAvailable(): boolean {
    return true;
  }
  async generate(req: AiPromptRequest): Promise<AiPromptResponse> {
    return {
      text: JSON.stringify({ mode: 'local-deterministic', promptSummary: req.user.slice(0, 160) }),
      provider: this.id,
      usedFallback: true,
    };
  }
}

export class OpenAiCompatibleAdapter implements AiProviderAdapter {
  readonly id = 'openai';
  private readonly apiKey: string | undefined;
  private readonly model: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;

  constructor(opts?: { apiKey?: string; model?: string; baseUrl?: string; timeoutMs?: number }) {
    this.apiKey = opts?.apiKey ?? process.env.OPENAI_API_KEY ?? process.env.AI_API_KEY;
    this.model = opts?.model ?? process.env.AI_MODEL ?? 'gpt-4o-mini';
    this.baseUrl = opts?.baseUrl ?? process.env.OPENAI_BASE_URL ?? 'https://api.openai.com/v1';
    this.timeoutMs = opts?.timeoutMs ?? 25000;
  }

  isAvailable(): boolean {
    return Boolean(this.apiKey);
  }

  async generate(req: AiPromptRequest): Promise<AiPromptResponse> {
    if (!this.apiKey) {
      throw new Error('OpenAI API key is not configured (set OPENAI_API_KEY or AI_API_KEY).');
    }
    const res = await fetchWithTimeout(
      `${this.baseUrl.replace(/\/$/, '')}/chat/completions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.apiKey}`,
        },
        body: JSON.stringify({
          model: this.model,
          temperature: req.temperature ?? 0.7,
          max_tokens: req.maxTokens ?? 1600,
          messages: [
            { role: 'system', content: req.system },
            { role: 'user', content: req.user },
          ],
        }),
      },
      this.timeoutMs
    );
    if (!res.ok) {
      throw new Error(`OpenAI request failed with HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content ?? '';
    return { text, provider: this.id, usedFallback: false };
  }
}

export class GeminiAiAdapter implements AiProviderAdapter {
  readonly id = 'gemini';
  private readonly apiKey: string | undefined;
  private readonly model: string;
  private readonly timeoutMs: number;

  constructor(opts?: { apiKey?: string; model?: string; timeoutMs?: number }) {
    this.apiKey = opts?.apiKey ?? process.env.GEMINI_API_KEY ?? process.env.AI_API_KEY;
    this.model = opts?.model ?? process.env.AI_MODEL ?? 'gemini-2.0-flash';
    this.timeoutMs = opts?.timeoutMs ?? 25000;
  }

  isAvailable(): boolean {
    return Boolean(this.apiKey);
  }

  async generate(req: AiPromptRequest): Promise<AiPromptResponse> {
    if (!this.apiKey) {
      throw new Error('Gemini API key is not configured (set GEMINI_API_KEY or AI_API_KEY).');
    }
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(this.model)}:generateContent?key=${encodeURIComponent(this.apiKey)}`;
    const res = await fetchWithTimeout(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: req.system }] },
          contents: [{ role: 'user', parts: [{ text: req.user }] }],
          generationConfig: {
            temperature: req.temperature ?? 0.7,
            maxOutputTokens: req.maxTokens ?? 1600,
          },
        }),
      },
      this.timeoutMs
    );
    if (!res.ok) {
      throw new Error(`Gemini request failed with HTTP ${res.status}`);
    }
    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    return { text, provider: this.id, usedFallback: false };
  }
}

export function createAiProvider(preferred?: string): AiProviderAdapter {
  const cfg = loadRuntimeConfig();
  const choice = (preferred ?? cfg.aiProvider).toLowerCase();

  if (choice === 'openai') {
    const adapter = new OpenAiCompatibleAdapter();
    if (adapter.isAvailable()) return adapter;
    defaultLogger.warn('ai', 'OPENAI_API_KEY/AI_API_KEY missing; falling back to local deterministic generator.');
  } else if (choice === 'gemini') {
    const adapter = new GeminiAiAdapter();
    if (adapter.isAvailable()) return adapter;
    defaultLogger.warn('ai', 'GEMINI_API_KEY/AI_API_KEY missing; falling back to local deterministic generator.');
  }
  return new LocalFallbackAiAdapter();
}
