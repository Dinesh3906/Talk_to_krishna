import express from 'express';
import type { AddressInfo } from 'node:net';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import chatRouter from '../chat.controller.js';
import { AIOrchestratorService } from '../../ai/ai-orchestrator.service.js';
import { HybridRetriever } from '../../ai/hybrid-retriever.js';

vi.mock('../../auth/auth.middleware.js', () => ({
  authMiddleware: (req: any, res: any, next: () => void) => {
    if (!req.headers.authorization?.startsWith('Bearer ')) {
      return res.status(401).json({ error: { code: 'UNAUTHORIZED', message: 'Missing or malformed Authorization header.' } });
    }
    req.user = { id: 'test-user', email: 'test@example.invalid' };
    next();
  },
}));
vi.mock('../../../db/index.js', () => ({ db: {} }));
vi.mock('../../../db/schema.js', () => ({ conversations: {}, messages: {}, messageCitations: {} }));
vi.mock('../../ai/ai-orchestrator.service.js', () => ({ AIOrchestratorService: { execute: vi.fn() } }));
vi.mock('../../ai/hybrid-retriever.js', () => ({ HybridRetriever: { retrieve: vi.fn() } }));

const app = express();
app.use(express.json());
app.use('/conversations', chatRouter);
let server: ReturnType<typeof app.listen>;
let endpoint = '';

beforeAll(async () => {
  server = app.listen(0);
  await new Promise<void>(resolve => server.once('listening', resolve));
  endpoint = `http://127.0.0.1:${(server.address() as AddressInfo).port}/conversations/retrieve`;
});

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

afterAll(async () => {
  if (server?.listening) await new Promise<void>(resolve => server.close(() => resolve()));
});

describe('authenticated retrieval-only endpoint', () => {
  it('requires bearer authentication before retrieving evidence', async () => {
    const response = await fetch(endpoint, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Unauthenticated query' }),
    });
    const body = await response.json() as any;

    expect(response.status).toBe(401);
    expect(body.error.code).toBe('UNAUTHORIZED');
    expect(HybridRetriever.retrieve).not.toHaveBeenCalled();
  });

  it('calls the retrieval service boundary and never invokes the generation orchestrator', async () => {
    vi.mocked(HybridRetriever.retrieve).mockResolvedValue({
      passages: [{ id: 'evidence-1', sourceType: 'mahabharata', sourceReference: 'Adi Parva 1', translation: 'Passage', relevanceScore: 0.9 } as any],
      corpusDoesNotEstablish: false, retrievalLatencyMs: 12, topScore: 0.9, scoreGap: 0.1,
      confidence: 'high', hasSufficientEvidence: true, retrievalStatus: 'evidence_selected', retrievalPath: 'database',
    });
    const response = await fetch(endpoint, {
      method: 'POST', headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Where did the Gita occur?', limit: 5 }),
    });
    const body = await response.json() as any;

    expect(response.status).toBe(200);
    expect(body.data.passages[0].sourceReference).toBe('Adi Parva 1');
    expect(body.data.retrievalPath).toBe('database');
    expect(HybridRetriever.retrieve).toHaveBeenCalledTimes(1);
    expect(AIOrchestratorService.execute).not.toHaveBeenCalled();
  });

  it('confirms a requested database timeout only when retrieval telemetry proves the fallback path', async () => {
    vi.stubEnv('NODE_ENV', 'test');
    vi.stubEnv('TALK_TO_KRISHNA_ENABLE_FAULT_INJECTION', 'true');
    vi.mocked(HybridRetriever.retrieve).mockResolvedValue({
      passages: [], corpusDoesNotEstablish: false, retrievalLatencyMs: 10, topScore: 0, scoreGap: 0,
      confidence: 'low', hasSufficientEvidence: false, retrievalStatus: 'database_unavailable',
      retrievalPath: 'database_timeout_fallback', timings: { databaseTimeout: true } as any,
    });
    const response = await fetch(endpoint, {
      method: 'POST', headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json', 'x-test-fault-inject': 'db_timeout' },
      body: JSON.stringify({ query: 'Test injected database timeout' }),
    });
    const body = await response.json() as any;

    expect(response.status).toBe(200);
    expect(body.data.faultInjection).toEqual({ scenario: 'db_timeout', confirmed: true });
    expect(HybridRetriever.retrieve).toHaveBeenCalledWith('Test injected database timeout', [], [], 5, [], undefined, { faultInjection: 'db_timeout' });
    expect(AIOrchestratorService.execute).not.toHaveBeenCalled();
  });

  it('rejects fault-injection headers outside the explicit test gate', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('TALK_TO_KRISHNA_ENABLE_FAULT_INJECTION', 'true');
    const response = await fetch(endpoint, {
      method: 'POST', headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json', 'x-test-fault-inject': 'db_timeout' },
      body: JSON.stringify({ query: 'Test disabled fault injection' }),
    });
    const body = await response.json() as any;

    expect(response.status).toBe(403);
    expect(body.error.code).toBe('TEST_FAULT_INJECTION_DISABLED');
    expect(HybridRetriever.retrieve).not.toHaveBeenCalled();
  });

  it('does not return retrieval exception details to the client', async () => {
    vi.mocked(HybridRetriever.retrieve).mockRejectedValue(new Error('database password=do-not-leak internal trace'));
    const response = await fetch(endpoint, {
      method: 'POST', headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: 'Force a retrieval error safely' }),
    });
    const body = await response.json() as any;

    expect(response.status).toBe(500);
    expect(body.error.code).toBe('RETRIEVAL_FAILED');
    expect(body.error.message).toBe('Retrieval failed. Please try again.');
    expect(JSON.stringify(body)).not.toContain('do-not-leak');
  });
});
