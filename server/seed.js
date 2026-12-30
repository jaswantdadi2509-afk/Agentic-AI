import { validateStartupEnv } from './config/env.js';
import { connectDB, closeDB } from './db/index.js';
import { SEED_SHIPMENTS } from './db/data.js';

async function seed() {
  validateStartupEnv();
  const db = await connectDB();
  console.log(`Connected to ${db.type.toUpperCase()} database.`);

  await db.shipments.upsertSeed(SEED_SHIPMENTS);
  const all = await db.shipments.findAll();

  console.log(`\nSeeded ${all.length} active fleet shipments for RoutePulse AI:`);
  console.table(all);
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDB();
  });
