import { createHash } from 'node:crypto';

interface CacheEntry<T> {
  storedAt: number;
  value: T;
}

/** Small process-local cache for corpus-only retrieval results. Keys are hashed so raw queries are not retained. */
export class RetrievalResultCache<T> {
  private readonly entries = new Map<string, CacheEntry<T>>();

  constructor(
    private readonly maxEntries = 500,
    private readonly ttlMs = 5 * 60_000,
    private readonly now: () => number = Date.now,
  ) {
    if (!Number.isInteger(maxEntries) || maxEntries < 1) throw new Error('maxEntries must be a positive integer.');
    if (!Number.isFinite(ttlMs) || ttlMs <= 0) throw new Error('ttlMs must be a positive number.');
  }

  private keyFor(keyParts: unknown[]): string {
    return createHash('sha256').update(JSON.stringify(keyParts)).digest('hex');
  }

  get(keyParts: unknown[]): T | undefined {
    const key = this.keyFor(keyParts);
    const entry = this.entries.get(key);
    if (!entry) return undefined;
    if (this.now() - entry.storedAt >= this.ttlMs) {
      this.entries.delete(key);
      return undefined;
    }
    // Promote the entry to the newest LRU position and isolate callers from the stored object.
    this.entries.delete(key);
    this.entries.set(key, entry);
    return structuredClone(entry.value);
  }

  set(keyParts: unknown[], value: T): void {
    const key = this.keyFor(keyParts);
    this.entries.delete(key);
    while (this.entries.size >= this.maxEntries) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey === undefined) break;
      this.entries.delete(oldestKey);
    }
    this.entries.set(key, { storedAt: this.now(), value: structuredClone(value) });
  }

  get size(): number {
    return this.entries.size;
  }
}
