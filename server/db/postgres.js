import pg from 'pg';

const { Pool } = pg;

let pool = null;

function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.password_hash,
    role: row.role || 'dispatcher',
    createdAt: row.created_at,
  };
}

function mapShipment(row) {
  if (!row) return null;
  return {
    id: row.id,
    shipmentId: row.shipment_id,
    customerName: row.customer_name,
    cargoName: row.cargo_name,
    packageValue: Number(row.package_value),
    origin: row.origin,
    destination: row.destination,
    lat: Number(row.lat),
    lng: Number(row.lng),
    driverName: row.driver_name,
    status: row.status,
    slaMinutes: Number(row.sla_minutes),
    createdAt: row.created_at,
  };
}

function mapOptimizationRun(row) {
  if (!row) return null;
  const trace = row.ai_trace_json && typeof row.ai_trace_json === 'object' ? row.ai_trace_json : {};
  return {
    id: row.id,
    userId: row.user_id,
    scenarioType: row.scenario_type,
    summary: row.summary,
    executiveSummary: trace.executiveSummary || row.summary,
    timeSavedMinutes: Number(row.time_saved_mins ?? trace.timeSavedMinutes ?? 0),
    fuelSavedPercent: Number(row.fuel_saved_pct ?? trace.fuelSavedPercent ?? 0),
    riskLevel: trace.riskLevel || 'Medium',
    optimizedOrder: Array.isArray(trace.optimizedOrder) ? trace.optimizedOrder : [],
    reroutedDrivers: Array.isArray(trace.reroutedDrivers) ? trace.reroutedDrivers : [],
    agentSteps: Array.isArray(trace.agentSteps) ? trace.agentSteps : [],
    incidentDetails: trace.incidentDetails || '',
    aiTraceJson: trace,
    createdAt: row.created_at,
  };
}

async function initSchema() {
  await pool.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`).catch(() => {});

  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'dispatcher',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await pool.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'dispatcher';
  `).catch(() => {});

  await pool.query(`
    CREATE TABLE IF NOT EXISTS shipments (
      id UUID DEFAULT gen_random_uuid(),
      shipment_id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      cargo_name TEXT NOT NULL,
      package_value NUMERIC(10, 2) NOT NULL DEFAULT 0,
      origin TEXT NOT NULL DEFAULT 'Central Depot',
      destination TEXT NOT NULL,
      lat DOUBLE PRECISION NOT NULL DEFAULT 37.7749,
      lng DOUBLE PRECISION NOT NULL DEFAULT -122.4194,
      driver_name TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'in_transit'
        CHECK (status IN ('in_transit', 'delayed', 'rerouted', 'delivered', 'cancelled')),
      sla_minutes INTEGER NOT NULL DEFAULT 30,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  // Safe migrations for pre-existing tables
  await pool.query(`ALTER TABLE shipments ADD COLUMN IF NOT EXISTS id UUID DEFAULT gen_random_uuid();`).catch(() => {});
  await pool.query(`ALTER TABLE shipments ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION NOT NULL DEFAULT 37.7749;`).catch(() => {});
  await pool.query(`ALTER TABLE shipments ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION NOT NULL DEFAULT -122.4194;`).catch(() => {});
  await pool.query(`ALTER TABLE shipments ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW();`).catch(() => {});

  await pool.query(`
    CREATE TABLE IF NOT EXISTS optimization_runs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      scenario_type TEXT NOT NULL DEFAULT 'General Optimization',
      summary TEXT NOT NULL DEFAULT '',
      time_saved_mins INTEGER NOT NULL DEFAULT 0,
      fuel_saved_pct NUMERIC(5, 2) NOT NULL DEFAULT 0,
      ai_trace_json JSONB NOT NULL DEFAULT '{}'::jsonb,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`ALTER TABLE optimization_runs ADD COLUMN IF NOT EXISTS scenario_type TEXT NOT NULL DEFAULT 'General Optimization';`).catch(() => {});
  await pool.query(`ALTER TABLE optimization_runs ADD COLUMN IF NOT EXISTS summary TEXT NOT NULL DEFAULT '';`).catch(() => {});
  await pool.query(`ALTER TABLE optimization_runs ADD COLUMN IF NOT EXISTS time_saved_mins INTEGER NOT NULL DEFAULT 0;`).catch(() => {});
  await pool.query(`ALTER TABLE optimization_runs ADD COLUMN IF NOT EXISTS fuel_saved_pct NUMERIC(5, 2) NOT NULL DEFAULT 0;`).catch(() => {});
  await pool.query(`ALTER TABLE optimization_runs ADD COLUMN IF NOT EXISTS ai_trace_json JSONB NOT NULL DEFAULT '{}'::jsonb;`).catch(() => {});

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_optimization_runs_user_created
    ON optimization_runs (user_id, created_at DESC);
  `);
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(value || ''));
}

export function createPostgresAdapter(connectionString) {
  return {
    type: 'postgresql',

    async connect() {
      const needsSsl =
        connectionString.includes('sslmode=require') ||
        connectionString.includes('supabase.co') ||
        connectionString.includes('supabase.com') ||
        connectionString.includes('neon.tech') ||
        connectionString.includes('render.com');

      pool = new Pool({
        connectionString,
        ...(needsSsl ? { ssl: { rejectUnauthorized: false } } : {}),
      });

      await pool.query('SELECT 1');
      await initSchema();
    },

    async close() {
      if (pool) {
        await pool.end();
        pool = null;
      }
    },

    users: {
      async findByEmail(email) {
        const { rows } = await pool.query(
          'SELECT * FROM users WHERE LOWER(email) = LOWER($1) LIMIT 1',
          [email]
        );
        return mapUser(rows[0]);
      },
      async findById(id) {
        if (!isUuid(id)) return null;
        const { rows } = await pool.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
        return mapUser(rows[0]);
      },
      async create({ name, email, passwordHash, role = 'dispatcher' }) {
        const { rows } = await pool.query(
          `INSERT INTO users (name, email, password_hash, role)
           VALUES ($1, LOWER($2), $3, $4)
           RETURNING *`,
          [name, email, passwordHash, role]
        );
        return mapUser(rows[0]);
      },
    },

    shipments: {
      async findAll() {
        const { rows } = await pool.query(
          'SELECT * FROM shipments ORDER BY created_at ASC, shipment_id ASC'
        );
        return rows.map(mapShipment);
      },
      async findByIdentifier(identifier) {
        if (!identifier) return null;
        if (isUuid(identifier)) {
          const { rows } = await pool.query('SELECT * FROM shipments WHERE id = $1 LIMIT 1', [identifier]);
          return mapShipment(rows[0]);
        }
        const { rows } = await pool.query(
          'SELECT * FROM shipments WHERE UPPER(shipment_id) = UPPER($1) LIMIT 1',
          [identifier]
        );
        return mapShipment(rows[0]);
      },
      async create(payload) {
        const { rows } = await pool.query(
          `INSERT INTO shipments (
             shipment_id, customer_name, cargo_name, package_value,
             origin, destination, lat, lng, driver_name, status, sla_minutes
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           RETURNING *`,
          [
            payload.shipmentId.toUpperCase(),
            payload.customerName,
            payload.cargoName,
            payload.packageValue,
            payload.origin || 'Central Depot',
            payload.destination,
            payload.lat,
            payload.lng,
            payload.driverName,
            payload.status || 'in_transit',
            payload.slaMinutes ?? 30,
          ]
        );
        return mapShipment(rows[0]);
      },
      async update(identifier, updates) {
        const fields = [];
        const values = [];
        let idx = 1;

        if (updates.status !== undefined) {
          fields.push(`status = $${idx++}`);
          values.push(updates.status);
        }
        if (updates.driverName !== undefined) {
          fields.push(`driver_name = $${idx++}`);
          values.push(updates.driverName);
        }
        if (updates.slaMinutes !== undefined) {
          fields.push(`sla_minutes = $${idx++}`);
          values.push(updates.slaMinutes);
        }

        if (fields.length === 0) {
          return this.findByIdentifier(identifier);
        }

        values.push(identifier);
        const whereClause = isUuid(identifier)
          ? `id = $${idx}`
          : `UPPER(shipment_id) = UPPER($${idx})`;

        const { rows } = await pool.query(
          `UPDATE shipments SET ${fields.join(', ')} WHERE ${whereClause} RETURNING *`,
          values
        );
        return mapShipment(rows[0]);
      },
      async upsertSeed(list) {
        for (const s of list) {
          await pool.query(
            `INSERT INTO shipments (
               shipment_id, customer_name, cargo_name, package_value,
               origin, destination, lat, lng, driver_name, status, sla_minutes
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
             ON CONFLICT (shipment_id) DO UPDATE SET
               customer_name = EXCLUDED.customer_name,
               cargo_name = EXCLUDED.cargo_name,
               package_value = EXCLUDED.package_value,
               origin = EXCLUDED.origin,
               destination = EXCLUDED.destination,
               lat = EXCLUDED.lat,
               lng = EXCLUDED.lng,
               driver_name = EXCLUDED.driver_name,
               status = EXCLUDED.status,
               sla_minutes = EXCLUDED.sla_minutes`,
            [
              s.shipmentId,
              s.customerName,
              s.cargoName,
              s.packageValue,
              s.origin,
              s.destination,
              s.lat,
              s.lng,
              s.driverName,
              s.status,
              s.slaMinutes,
            ]
          );
        }
      },
    },

    optimizationRuns: {
      async create({ userId, scenarioType, summary, timeSavedMinutes, fuelSavedPercent, aiTraceJson }) {
        const { rows } = await pool.query(
          `INSERT INTO optimization_runs (
             user_id, scenario_type, summary, time_saved_mins, fuel_saved_pct, ai_trace_json
           )
           VALUES ($1, $2, $3, $4, $5, $6::jsonb)
           RETURNING *`,
          [
            userId,
            scenarioType,
            summary,
            Math.round(timeSavedMinutes || 0),
            Number(fuelSavedPercent || 0),
            JSON.stringify(aiTraceJson || {}),
          ]
        );
        return mapOptimizationRun(rows[0]);
      },
      async findByUser(userId) {
        const { rows } = await pool.query(
          'SELECT * FROM optimization_runs WHERE user_id = $1 ORDER BY created_at DESC',
          [userId]
        );
        return rows.map(mapOptimizationRun);
      },
    },
  };
}
