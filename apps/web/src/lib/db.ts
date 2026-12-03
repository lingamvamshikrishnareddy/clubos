import { Pool, type QueryResultRow } from "pg";

declare global {
  // Reuse the connection pool across Next.js hot reloads in development.
  var __clubosPool: Pool | undefined;
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not configured.");
  }

  // TODO(security): For multi-tenant production use with real club data, add OAuth/OIDC
  // authentication and connect as the restricted `clubos_app` PostgreSQL role with
  // `SET LOCAL app.user_id = $1` per transaction so row-level security (0011) is enforced.
  return new Pool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
  });
}

function getPool(): Pool {
  if (!globalThis.__clubosPool) {
    globalThis.__clubosPool = createPool();
  }
  return globalThis.__clubosPool;
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  params: readonly unknown[] = [],
): Promise<T[]> {
  try {
    const result = await getPool().query<T>(sql, [...params]);
    return result.rows;
  } catch (err) {
    // Log only non-sensitive error message; never log connection strings or query parameters.
    const message = err instanceof Error ? err.message : "Unknown database error";
    console.error("Database query failed:", message);
    throw new Error("Unable to load data from database.");
  }
}

export async function checkDbHealth(): Promise<boolean> {
  try {
    await getPool().query("SELECT 1");
    return true;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown database error";
    console.error("Database health check failed:", message);
    return false;
  }
}
