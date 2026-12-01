import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;

function buildPoolConfig() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL environment variable is required.');
  }

  const shouldUseSsl =
    process.env.DB_SSL === 'true' ||
    connectionString.includes('neon.tech') ||
    connectionString.includes('sslmode=require');

  return {
    connectionString,
    ssl: shouldUseSsl ? { rejectUnauthorized: false } : false,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000,
  };
}

let poolInstance = null;

export function getPool() {
  if (!poolInstance) {
    poolInstance = new Pool(buildPoolConfig());
    poolInstance.on('error', (err) => {
      console.error('Unexpected PostgreSQL pool error:', err);
    });
  }
  return poolInstance;
}

export function setPoolForTesting(customPool) {
  poolInstance = customPool;
}

export async function query(text, params = []) {
  const pool = getPool();
  return pool.query(text, params);
}
