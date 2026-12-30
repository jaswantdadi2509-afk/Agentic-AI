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
    createdAt: row.created_at,
  };
}

function mapShipment(row) {
  if (!row) return null;
  return {
    shipmentId: row.shipment_id,
    customerName: row.customer_name,
    cargoName: row.cargo_name,
    packageValue: Number(row.package_value),
    origin: row.origin,
    destination: row.destination,
    driverName: row.driver_name,
    status: row.status,
    slaMinutes: Number(row.sla_minutes),
  };
}

function mapRun(row) {
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    disruptionText: row.disruption_text,
    shipmentId: row.shipment_id,
    disruptionType: row.disruption_type,
    severity: row.severity,
    delayMinutes: Number(row.delay_minutes),
    status: row.status,
    reroutePlan: row.reroute_plan,
    etaDeltaMinutes: Number(row.eta_delta_minutes),
    estimatedCostUsd: Number(row.estimated_cost_usd),
    steps: Array.isArray(row.steps) ? row.steps : [],
    finalMessage: row.final_message,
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
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS shipments (
      shipment_id TEXT PRIMARY KEY,
      customer_name TEXT NOT NULL,
      cargo_name TEXT NOT NULL,
      package_value NUMERIC(10, 2) NOT NULL,
      origin TEXT NOT NULL,
      destination TEXT NOT NULL,
      driver_name TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('in_transit', 'delayed', 'rerouted', 'delivered', 'cancelled')),
      sla_minutes INTEGER NOT NULL DEFAULT 0
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS optimization_runs (
      id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      disruption_text TEXT NOT NULL,
      shipment_id TEXT,
      disruption_type TEXT NOT NULL,
      severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
      delay_minutes INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK (
        status IN (
          'AUTO_REROUTED',
          'POLICY_REJECTED',
          'NEEDS_DISPATCHER_REVIEW',
          'DISPATCHER_APPROVED',
          'DISPATCHER_REJECTED'
        )
      ),
      reroute_plan TEXT NOT NULL DEFAULT '',
      eta_delta_minutes INTEGER NOT NULL DEFAULT 0,
      estimated_cost_usd NUMERIC(10, 2) NOT NULL DEFAULT 0,
      steps JSONB NOT NULL DEFAULT '[]'::jsonb,
      final_message TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);

  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_optimization_runs_user_created
    ON optimization_runs (user_id, created_at DESC);
  `);
}

export function createPostgresAdapter(connectionString) {
  return {
    type: 'postgresql',

    async connect() {
      const needsSsl =
        connectionString.includes('sslmode=require') ||
        connectionString.includes('supabase.co') ||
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
        const { rows } = await pool.query('SELECT * FROM users WHERE id = $1 LIMIT 1', [id]);
        return mapUser(rows[0]);
      },
      async create({ name, email, passwordHash }) {
        const { rows } = await pool.query(
          `INSERT INTO users (name, email, password_hash)
           VALUES ($1, LOWER($2), $3)
           RETURNING *`,
          [name, email, passwordHash]
        );
        return mapUser(rows[0]);
      },
    },

    shipments: {
      async findAll() {
        const { rows } = await pool.query('SELECT * FROM shipments ORDER BY shipment_id ASC');
        return rows.map(mapShipment);
      },
      async findByShipmentId(shipmentId) {
        if (!shipmentId) return null;
        const { rows } = await pool.query(
          'SELECT * FROM shipments WHERE UPPER(shipment_id) = UPPER($1) LIMIT 1',
          [shipmentId]
        );
        return mapShipment(rows[0]);
      },
      async updateStatus(shipmentId, status) {
        if (!shipmentId) return null;
        const { rows } = await pool.query(
          `UPDATE shipments SET status = $1 WHERE UPPER(shipment_id) = UPPER($2) RETURNING *`,
          [status, shipmentId]
        );
        return mapShipment(rows[0]);
      },
      async upsertSeed(list) {
        for (const s of list) {
          await pool.query(
            `INSERT INTO shipments (
               shipment_id, customer_name, cargo_name, package_value,
               origin, destination, driver_name, status, sla_minutes
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
             ON CONFLICT (shipment_id) DO UPDATE SET
               customer_name = EXCLUDED.customer_name,
               cargo_name = EXCLUDED.cargo_name,
               package_value = EXCLUDED.package_value,
               origin = EXCLUDED.origin,
               destination = EXCLUDED.destination,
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
              s.driverName,
              s.status,
              s.slaMinutes,
            ]
          );
        }
      },
    },

    optimizationRuns: {
      async create(payload) {
        const { rows } = await pool.query(
          `INSERT INTO optimization_runs (
             user_id, disruption_text, shipment_id, disruption_type, severity,
             delay_minutes, status, reroute_plan, eta_delta_minutes,
             estimated_cost_usd, steps, final_message
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12)
           RETURNING *`,
          [
            payload.userId,
            payload.disruptionText,
            payload.shipmentId || null,
            payload.disruptionType,
            payload.severity,
            payload.delayMinutes || 0,
            payload.status,
            payload.reroutePlan || '',
            payload.etaDeltaMinutes || 0,
            payload.estimatedCostUsd || 0,
            JSON.stringify(payload.steps || []),
            payload.finalMessage,
          ]
        );
        return mapRun(rows[0]);
      },
      async findByIdForUser(id, userId) {
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
          return null;
        }
        const { rows } = await pool.query(
          'SELECT * FROM optimization_runs WHERE id = $1 AND user_id = $2 LIMIT 1',
          [id, userId]
        );
        return mapRun(rows[0]);
      },
      async updateStatus(id, userId, status) {
        if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
          return null;
        }
        const { rows } = await pool.query(
          `UPDATE optimization_runs SET status = $1 WHERE id = $2 AND user_id = $3 RETURNING *`,
          [status, id, userId]
        );
        return mapRun(rows[0]);
      },
      async findByUser(userId) {
        const { rows } = await pool.query(
          'SELECT * FROM optimization_runs WHERE user_id = $1 ORDER BY created_at DESC',
          [userId]
        );
        return rows.map(mapRun);
      },
    },
  };
}
