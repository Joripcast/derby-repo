import { Pool, type QueryResult, type QueryResultRow } from 'pg';

const globalForPg = globalThis as unknown as {
  pgPool: Pool | undefined;
};

export function getPgPool(): Pool {
  if (!globalForPg.pgPool) {
    globalForPg.pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 20,
      idleTimeoutMillis: 30_000,
    });
  }
  return globalForPg.pgPool;
}

/**
 * Execute parameterized SQL ($1, $2, ...) via pg.Pool.
 * String interpolation in SQL is strictly prohibited by DERBY Constitution Principle II.
 */
export async function queryParameterized<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: ReadonlyArray<unknown>
): Promise<QueryResult<T>> {
  const pool = getPgPool();
  return pool.query<T>(sql, [...params]);
}
