const { Pool } = require('pg');
require('dotenv').config();

const rawUrl = [
  process.env.POSTGRES_URL,
  process.env.DATABASE_URL,
  process.env.POSTGRES_URL_NON_POOLING,
].find((v) => typeof v === 'string' && /^postgres(ql)?:\/\//.test(v.trim()));

const poolOptions = {
  max: Number(process.env.DB_POOL_MAX) || 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
};

let poolConfig;
if (rawUrl) {
  const parsed = new URL(rawUrl.trim());
  const sslMode = parsed.searchParams.get('sslmode');
  parsed.searchParams.delete('sslmode');

  const sslDisabled = process.env.DB_SSL === 'false' || sslMode === 'disable';

  poolConfig = {
    ...poolOptions,
    connectionString: parsed.toString(),
    ssl: sslDisabled ? false : { rejectUnauthorized: false },
  };
} else {
  poolConfig = {
    ...poolOptions,
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  };
}

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('Erro inesperado em cliente ocioso do PostgreSQL:', err.message);
});

module.exports = pool;
