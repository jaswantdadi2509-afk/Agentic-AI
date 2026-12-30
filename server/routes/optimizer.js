import express from 'express';
import { z } from 'zod';
import { getDB } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { runFleetOptimizer } from '../services/optimizer.js';

const router = express.Router();

const runSchema = z.object({
  scenarioType: z.string().trim().min(2, 'Scenario type is required').max(120),
  shipmentIds: z.array(z.string().trim().min(1)).optional(),
  incidentDetails: z.string().trim().max(2000).optional().default(''),
});

router.use(requireAuth);

router.post('/run', async (req, res, next) => {
  try {
    const parsed = runSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const { scenarioType, shipmentIds, incidentDetails } = parsed.data;
    const db = getDB();
    const allShipments = await db.shipments.findAll();

    let targetShipments = allShipments.filter(
      (s) => s.status !== 'delivered' && s.status !== 'cancelled'
    );

    if (Array.isArray(shipmentIds) && shipmentIds.length > 0) {
      const requestedSet = new Set(shipmentIds.map((id) => id.toUpperCase()));
      const filtered = allShipments.filter((s) => requestedSet.has(s.shipmentId.toUpperCase()));
      if (filtered.length > 0) {
        targetShipments = filtered;
      }
    }

    if (targetShipments.length === 0) {
      return res.status(400).json({
        error: 'No active shipments found to optimize. Add a shipment or run npm run seed.',
      });
    }

    const result = await runFleetOptimizer({
      scenarioType,
      shipments: targetShipments,
      incidentDetails,
    });

    // Apply reroute status & driver reassignment updates to the live DB
    for (const reassign of result.reroutedDrivers || []) {
      await db.shipments.update(reassign.shipmentId, {
        status: 'rerouted',
        driverName: reassign.toDriver,
      }).catch(() => {});
    }

    // Mark delayed stops that were included in optimization as rerouted if not reassigned
    for (const item of result.optimizedOrder || []) {
      const orig = targetShipments.find((s) => s.shipmentId === item.shipmentId);
      if (orig && orig.status === 'delayed') {
        await db.shipments.update(item.shipmentId, { status: 'rerouted' }).catch(() => {});
      }
    }

    const aiTraceJson = {
      ...result,
      incidentDetails,
    };

    const saved = await db.optimizationRuns.create({
      userId: req.user.id,
      scenarioType,
      summary: result.executiveSummary,
      timeSavedMinutes: result.timeSavedMinutes,
      fuelSavedPercent: result.fuelSavedPercent,
      aiTraceJson,
    });

    return res.status(201).json(saved);
  } catch (err) {
    return next(err);
  }
});

router.get('/history', async (req, res, next) => {
  try {
    const db = getDB();
    const runs = await db.optimizationRuns.findByUser(req.user.id);
    return res.status(200).json({ runs });
  } catch (err) {
    return next(err);
  }
});

export default router;
