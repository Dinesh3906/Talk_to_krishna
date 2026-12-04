import { describe, expect, it, vi } from 'vitest';
import type { AIProvider, CompletionOptions, CompletionResult } from '../ai-provider.interface.js';
import { streamCompletionWithBoundedRetry } from '../ai-provider.factory.js';

function provider(streamCompletion: AIProvider['streamCompletion']): AIProvider {
  return {
    providerName: 'groq',
    generateCompletion: vi.fn(async (): Promise<CompletionResult> => ({ content: '' })),
    streamCompletion,
    generateEmbeddings: vi.fn(async () => []),
  };
}

describe('bounded provider stream retry', () => {
  it('retries a transient failure before output and reports the attempt count', async () => {
    let calls = 0;
    const chunks: string[] = [];
    const fake = provider(async (_options: CompletionOptions, onChunk) => {
      calls++;
      if (calls === 1) throw Object.assign(new Error('HTTP 503 temporarily unavailable'), { status: 503 });
      onChunk('complete response');
      return { content: 'complete response' };
    });

    const result = await streamCompletionWithBoundedRetry(fake, { messages: [] }, token => chunks.push(token), {
      maxAttempts: 2, totalDeadlineMs: 1000, perAttemptTimeoutMs: 500, baseBackoffMs: 0,
    });

    expect(calls).toBe(2);
    expect(result.attemptCount).toBe(2);
    expect(chunks).toEqual(['complete response']);
  });

  it('does not retry after a partial token has reached the caller', async () => {
    let calls = 0;
    const chunks: string[] = [];
    const fake = provider(async (_options, onChunk) => {
      calls++;
      onChunk('partial');
      throw new Error('503 after partial output');
    });

    await expect(streamCompletionWithBoundedRetry(fake, { messages: [] }, token => chunks.push(token), {
      maxAttempts: 3, totalDeadlineMs: 1000, perAttemptTimeoutMs: 500, baseBackoffMs: 0,
    })).rejects.toThrow('503 after partial output');
    expect(calls).toBe(1);
    expect(chunks).toEqual(['partial']);
  });

  it('enforces the total attempt bound and exposes the final retry count', async () => {
    let calls = 0;
    const fake = provider(async () => {
      calls++;
      throw new Error('HTTP 502 bad gateway');
    });

    const started = Date.now();
    await expect(streamCompletionWithBoundedRetry(fake, { messages: [] }, () => undefined, {
      maxAttempts: 2, totalDeadlineMs: 1000, perAttemptTimeoutMs: 500, baseBackoffMs: 0,
    })).rejects.toMatchObject({ attemptCount: 2 });
    expect(calls).toBe(2);
    expect(Date.now() - started).toBeLessThan(500);
  });

  it('aborts an unresponsive attempt and ignores tokens arriving after timeout', async () => {
    let lateChunk: ((token: string) => void) | undefined;
    let signal: AbortSignal | undefined;
    const fake = provider((options, onChunk) => {
      signal = options.signal;
      lateChunk = onChunk;
      return new Promise<CompletionResult>(() => undefined);
    });
    const chunks: string[] = [];

    await expect(streamCompletionWithBoundedRetry(fake, { messages: [] }, token => chunks.push(token), {
      maxAttempts: 1, totalDeadlineMs: 100, perAttemptTimeoutMs: 20,
    })).rejects.toThrow('ETIMEDOUT');
    lateChunk?.('late token');
    expect(signal?.aborted).toBe(true);
    expect(chunks).toEqual([]);
  });
});
