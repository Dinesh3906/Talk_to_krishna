import { describe, expect, it } from 'vitest';
import { RetrievalResultCache } from '../retrieval-result-cache.js';

describe('corpus retrieval result cache', () => {
  it('returns cloned results for equivalent request keys and separates retrieval configuration', () => {
    const cache = new RetrievalResultCache<{ passages: Array<{ id: string }> }>(10, 1000);
    const firstKey = ['normalized query', ['Draupadi', 'Bhima'], 5, null];
    const secondKey = ['normalized query', ['Bhima', 'Draupadi'], 5, null];
    cache.set(firstKey, { passages: [{ id: 'evidence-1' }] });

    const cached = cache.get(firstKey)!;
    expect(cached.passages[0].id).toBe('evidence-1');
    cached.passages[0].id = 'mutated';
    expect(cache.get(firstKey)?.passages[0].id).toBe('evidence-1');
    expect(cache.get(secondKey)).toBeUndefined();
  });

  it('expires entries at the TTL boundary and evicts the least recently used item at capacity', () => {
    let now = 10;
    const cache = new RetrievalResultCache<string>(2, 50, () => now);
    cache.set(['first'], 'one');
    now += 1;
    cache.set(['second'], 'two');
    expect(cache.get(['first'])).toBe('one'); // Promote first, making second least recently used.
    cache.set(['third'], 'three');
    expect(cache.get(['second'])).toBeUndefined();
    expect(cache.get(['first'])).toBe('one');
    now += 50;
    expect(cache.get(['first'])).toBeUndefined();
    expect(cache.get(['third'])).toBeUndefined();
    expect(cache.size).toBe(0);
  });
});
