import { AIProvider, CompletionOptions, CompletionResult } from './ai-provider.interface.js';
import { GeminiProvider } from './providers/gemini.provider.js';
import { OpenAIProvider } from './providers/openai.provider.js';
import { GroqProvider } from './providers/groq.provider.js';

class ResilientFallbackProvider implements AIProvider {
  private primary: AIProvider;
  private fallback?: AIProvider;

  constructor(primary: AIProvider, fallback?: AIProvider) {
    this.primary = primary;
    this.fallback = fallback;
  }

  get providerName(): AIProvider['providerName'] {
    return this.primary.providerName;
  }

  async generateCompletion(options: CompletionOptions): Promise<CompletionResult> {
    try {
      return await this.primary.generateCompletion(options);
    } catch (err: any) {
      if (this.fallback && this.isRecoverable(err)) {
        console.warn('[AIProvider] Primary provider failed; using fallback.', {
          provider: this.primary.providerName,
          fallbackProvider: this.fallback.providerName,
          operation: 'generate_completion',
        });
        return await this.fallback.generateCompletion(options);
      }
      throw err;
    }
  }

  async streamCompletion(
    options: CompletionOptions,
    onChunk: (token: string) => void
  ): Promise<CompletionResult> {
    let primaryEmitted = false;
    try {
      return await this.primary.streamCompletion(options, token => {
        primaryEmitted = true;
        onChunk(token);
      });
    } catch (err: any) {
      if (this.fallback && !primaryEmitted && this.isRecoverable(err)) {
        console.warn('[AIProvider] Primary provider stream failed; using fallback.', {
          provider: this.primary.providerName,
          fallbackProvider: this.fallback.providerName,
          operation: 'stream_completion',
        });
        return await this.fallback.streamCompletion(options, onChunk);
      }
      throw err;
    }
  }

  async generateEmbeddings(texts: string[]): Promise<number[][]> {
    try {
      return await this.primary.generateEmbeddings(texts);
    } catch (err: any) {
      if (this.fallback) {
        return await this.fallback.generateEmbeddings(texts);
      }
      throw err;
    }
  }

  private isRecoverable(err: any): boolean {
    const msg = (err?.message || '').toLowerCase();
    return (
      msg.includes('timeout') ||
      msg.includes('etimedout') ||
      /\b50[0234]\b/.test(msg) ||
      msg.includes('401') ||
      msg.includes('429') ||
      msg.includes('invalid api key') ||
      msg.includes('quota') ||
      msg.includes('rate limit') ||
      msg.includes('not configured') ||
      msg.includes('econnrefused') ||
      msg.includes('fetch failed')
    );
  }
}

export interface BoundedRetryOptions {
  maxAttempts?: number;
  totalDeadlineMs?: number;
  perAttemptTimeoutMs?: number;
  baseBackoffMs?: number;
}

function isRetryableProviderError(error: unknown): boolean {
  const message = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  return /timeout|etimedout|econnreset|fetch failed|\b(?:408|429|500|502|503|504)\b|temporarily unavailable/.test(message);
}

/** Retries only before a visible token has been emitted, avoiding duplicated output. */
export async function streamCompletionWithBoundedRetry(
  provider: AIProvider,
  options: CompletionOptions,
  onChunk: (token: string) => void,
  config: BoundedRetryOptions = {},
): Promise<CompletionResult> {
  const maxAttempts = Math.max(1, Math.min(config.maxAttempts ?? 2, 3));
  const totalDeadlineMs = config.totalDeadlineMs ?? 15_000;
  const perAttemptTimeoutMs = config.perAttemptTimeoutMs ?? 7_000;
  const baseBackoffMs = config.baseBackoffMs ?? 100;
  const deadline = Date.now() + totalDeadlineMs;
  let emitted = false;
  let attempt = 0;

  while (attempt < maxAttempts) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error('Provider retry deadline exceeded (TIMEOUT).');
    attempt++;
    const controller = new AbortController();
    let attemptActive = true;
    const attemptTimeout = Math.max(1, Math.min(perAttemptTimeoutMs, remaining));
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;
    try {
      const result = await Promise.race([
        provider.streamCompletion({ ...options, signal: controller.signal }, token => {
          if (!attemptActive) return;
          emitted = true;
          onChunk(token);
        }),
        new Promise<never>((_, reject) => {
          timeoutHandle = setTimeout(() => {
            attemptActive = false;
            controller.abort();
            reject(new Error(`Provider attempt exceeded ${attemptTimeout}ms (ETIMEDOUT).`));
          }, attemptTimeout);
        }),
      ]);
      attemptActive = false;
      return { ...result, attemptCount: attempt };
    } catch (error) {
      attemptActive = false;
      controller.abort();
      const timeLeft = deadline - Date.now();
      if (error && typeof error === 'object') Object.assign(error, { attemptCount: attempt });
      if (emitted || attempt >= maxAttempts || !isRetryableProviderError(error) || timeLeft <= 0) throw error;
      const delay = Math.min(baseBackoffMs * (2 ** (attempt - 1)), timeLeft);
      await new Promise(resolve => setTimeout(resolve, delay));
    } finally {
      if (timeoutHandle) clearTimeout(timeoutHandle);
    }
  }
  throw new Error('Provider retry attempts exhausted.');
}

export class AIProviderFactory {
  private static instance: AIProvider | null = null;
  private static isManual: boolean = false;
  private static cachedKey: string = '';
  private static cachedProvider: string = '';

  public static getProvider(): AIProvider {
    if (this.isManual && this.instance) {
      return this.instance;
    }

    const rawKey = (
      process.env.AI_API_KEY ||
      process.env.GROQ_API_KEY ||
      process.env.GEMINI_API_KEY ||
      process.env.OPENAI_API_KEY ||
      ''
    ).trim();

    let configuredProvider = (process.env.AI_PROVIDER || '').toLowerCase().trim();

    if (this.instance && this.cachedKey === rawKey && this.cachedProvider === configuredProvider) {
      return this.instance;
    }

    this.cachedKey = rawKey;
    this.cachedProvider = configuredProvider;

    // Auto-detect provider if not set or set to 'auto'
    if (!configuredProvider || configuredProvider === 'auto') {
      if (rawKey.startsWith('gsk_') || process.env.GROQ_API_KEY) {
        configuredProvider = 'groq';
      } else if (rawKey.startsWith('sk-') || process.env.OPENAI_API_KEY) {
        configuredProvider = 'openai';
      } else {
        configuredProvider = 'gemini';
      }
    } else if (configuredProvider === 'gemini' && rawKey.startsWith('gsk_')) {
      // Key format is unmistakably Groq; prevent immediate 401 error from Gemini
      configuredProvider = 'groq';
    } else if (configuredProvider === 'groq' && rawKey.startsWith('AIza')) {
      configuredProvider = 'gemini';
    }

    let primary: AIProvider;
    let fallback: AIProvider | undefined;

    switch (configuredProvider) {
      case 'groq':
        primary = new GroqProvider();
        if (process.env.GEMINI_API_KEY || (process.env.AI_API_KEY && !process.env.AI_API_KEY.startsWith('gsk_'))) {
          fallback = new GeminiProvider();
        }
        break;
      case 'openai':
        primary = new OpenAIProvider();
        if (process.env.GROQ_API_KEY) {
          fallback = new GroqProvider();
        }
        break;
      case 'gemini':
      default:
        primary = new GeminiProvider();
        if (process.env.GROQ_API_KEY || rawKey.startsWith('gsk_')) {
          fallback = new GroqProvider();
        }
        break;
    }

    this.instance = fallback ? new ResilientFallbackProvider(primary, fallback) : primary;
    return this.instance;
  }

  public static setProvider(provider: AIProvider): void {
    this.instance = provider;
    this.isManual = true;
  }

  public static resetProvider(): void {
    this.instance = null;
    this.isManual = false;
    this.cachedKey = '';
    this.cachedProvider = '';
  }
}
