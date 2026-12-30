import { config } from '../config/env.js';
import { createPostgresAdapter } from './postgres.js';
import { createMongoAdapter } from './mongo.js';

let adapter = null;

function resolveAdapter(databaseUrl) {
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not configured in server/.env');
  }
  const normalized = databaseUrl.trim().toLowerCase();
  if (normalized.startsWith('postgres://') || normalized.startsWith('postgresql://')) {
    return createPostgresAdapter(databaseUrl);
  }
  if (normalized.startsWith('mongodb://') || normalized.startsWith('mongodb+srv://')) {
    return createMongoAdapter(databaseUrl);
  }
  throw new Error(
    `Unsupported DATABASE_URL protocol. Expected postgresql://, postgres://, mongodb://, or mongodb+srv://.`
  );
}

export async function connectDB() {
  if (!adapter) {
    adapter = resolveAdapter(config.databaseUrl);
  }
  await adapter.connect();
  return adapter;
}

export function getDB() {
  if (!adapter) {
    throw new Error('Database has not been initialized. Call connectDB() first.');
  }
  return adapter;
}

export async function closeDB() {
  if (adapter) {
    await adapter.close();
    adapter = null;
  }
}
