import { Pool } from "pg";

const globalForDb = globalThis as typeof globalThis & {
  __collabTravelPool?: Pool;
};

function createPool(): Pool {
  const rawUrl = [
    process.env.POSTGRES_URL,
    process.env.DATABASE_URL,
    process.env.POSTGRES_URL_NON_POOLING,
    process.env.POSTGRES_PRISMA_URL,
  ].find((v) => typeof v === "string" && /^postgres(ql)?:\/\//.test(v.trim()));

  const poolOptions = {
    max: Number(process.env.DB_POOL_MAX) || 5,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 10_000,
  };

  let pool: Pool;

  if (rawUrl) {
    const parsed = new URL(rawUrl.trim());
    const sslMode = parsed.searchParams.get("sslmode");
    parsed.searchParams.delete("sslmode");

    const sslDisabled = process.env.DB_SSL === "false" || sslMode === "disable";

    pool = new Pool({
      ...poolOptions,
      connectionString: parsed.toString(),
      ssl: sslDisabled ? false : { rejectUnauthorized: false },
    });
  } else if (process.env.DB_HOST) {
    pool = new Pool({
      ...poolOptions,
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT) || 5432,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      ssl: process.env.DB_SSL === "true" ? { rejectUnauthorized: false } : undefined,
    });
  } else {
    throw new Error(
      "Banco de dados não configurado no servidor (defina POSTGRES_URL ou DATABASE_URL).",
    );
  }

  pool.on("error", (err) => {
    console.error("Erro inesperado em cliente ocioso do PostgreSQL:", err.message);
  });

  return pool;
}

export function getPool(): Pool {
  if (!globalForDb.__collabTravelPool) {
    globalForDb.__collabTravelPool = createPool();
  }
  return globalForDb.__collabTravelPool;
}
