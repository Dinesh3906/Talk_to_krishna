import { describe, expect, it } from 'vitest';
import { HybridRetriever } from '../hybrid-retriever.js';

describe('retrieval database timeout fault injection', () => {
  it('takes the bounded query timeout path and records it without touching PostgreSQL', async () => {
    let observed: { timedOut: boolean; rowsReturned: number } | undefined;
    await expect(HybridRetriever.queryWithTimeout(
      'SELECT 1', [], 1000, timing => { observed = timing; }, true,
    )).rejects.toMatchObject({ code: 'ETIMEDOUT' });

    expect(observed).toMatchObject({ timedOut: true, rowsReturned: 0 });
  });
});
