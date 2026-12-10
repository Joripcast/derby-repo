import { describe, expect, it } from 'vitest';
import { searchKnowledgeBase } from '@/services/search-service';

const hasDb = Boolean(process.env.DATABASE_URL && process.env.RUN_PG_TESTS === '1');

describe.skipIf(!hasDb)('PostgreSQL 18 Stress Benchmark: 10,000 tsvector Queries', () => {
  it('executes 10,000 parameterized FTS queries within latency budget', async () => {
    const start = performance.now();
    const terms = ['RAHMA', 'PRESTON', '3001', 'ADR-001', 'PostgreSQL'];
    const batchSize = 50;
    for (let i = 0; i < 10_000; i += batchSize) {
      await Promise.all(
        Array.from({ length: batchSize }, (_, j) =>
          searchKnowledgeBase(terms[(i + j) % terms.length] ?? 'RAHMA', 10)
        )
      );
    }
    const elapsedMs = performance.now() - start;
    expect(elapsedMs).toBeLessThan(60_000);
  }, 65_000);
});
