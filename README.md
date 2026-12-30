# RoutePulse AI — Dynamic Last-Mile Delivery & Disruption Optimizer

Full-stack Agentic AI logistics command center built with **React (Vite + Tailwind CSS)**, **Express.js**, **PostgreSQL or MongoDB** (auto-detected via `DATABASE_URL`), and **Google Gemini (`gemini-2.5-flash`)**.

> Previous **ResolvePilot AI** source files are safely backed up in `_backup_resolvepilot/`.

## Autonomous 3-Step Pipeline (`server/services/optimizer.js`)
1. **Parse Disruption Alert (Gemini Call 1):** Extracts `{ disruptionType, severity, shipmentId, delayMinutes, summary }` as strict JSON.
2. **Check Fleet & SLA Policy (Backend Tool Execution):** Queries `Shipments`, enforces deterministic rules:
   - `AUTO_REROUTED`: Active shipment, `packageValue <= 500`, `delayMinutes <= 60`, non-critical severity. Automatically updates shipment status to `rerouted`.
   - `POLICY_REJECTED`: Shipment already `delivered` or `cancelled`.
   - `NEEDS_DISPATCHER_REVIEW`: Not found, `packageValue > 500`, `delayMinutes > 60`, or `critical` severity.
3. **Plan Reroute & Notify Customer (Gemini Call 2):** Produces `reroutePlan`, `etaDeltaMinutes`, `estimatedCostUsd`, a 3-item `steps` reasoning trace, and a polished customer ETA notification email.

## Seeded Fleet Shipments (`server/seed.js`)
- `SHP-201`: Medical Supply Kit ($180, `in_transit`) — *Auto-reroute demo*
- `SHP-202`: Cold-Chain Groceries ($95, `in_transit`)
- `SHP-203`: Precision Servo Array ($1,250, `in_transit`) — *Dispatcher HITL escalation*
- `SHP-204`: Home Office Desk ($340, `delivered`) — *Policy-reject demo*
- `SHP-205`: Express Electronics ($420, `delayed`)

## Run Locally

1. **Seed the database** (uses your existing `server/.env`):
   ```bash
   cd server
   npm run seed
   ```
2. **Start backend & frontend:**
   ```bash
   # Terminal 1
   cd server && npm run dev

   # Terminal 2
   cd client && npm run dev
   ```
3. Open `http://localhost:5173`, register a dispatcher account, and test the 3 simulation scenarios.
