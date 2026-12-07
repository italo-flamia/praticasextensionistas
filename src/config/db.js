const { Pool } = require('pg');
require('dotenv').config();

const rawUrl = [process.env.POSTGRES_URL, process.env.DATABASE_URL].find(
  (v) => typeof v === 'string' && /^postgres(ql)?:\/\//.test(v.trim()),
);

let connectionString;
if (rawUrl) {
  const parsed = new URL(rawUrl.trim());
  parsed.searchParams.delete('sslmode');
  connectionString = parsed.toString();
}

const pool = connectionString
  ? new Pool({
      connectionString,
      ssl:
        process.env.DB_SSL === 'false'
          ? false
          : { rejectUnauthorized: false },
    })
  : new Pool({
      host:     process.env.DB_HOST,
      port:     process.env.DB_PORT,
      user:     process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
    });

module.exports = pool;
