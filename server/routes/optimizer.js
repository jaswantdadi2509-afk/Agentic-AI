import express from 'express';
import { z } from 'zod';
import { getDB } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';
import { runDisruptionOptimizer } from '../services/optimizer.js';

const router = express.Router();

const runSchema = z.object({
  disruptionText: z
    .string()
    .trim()
    .min(10, 'Disruption alert must be at least 10 characters long.')
    .max(5000, 'Disruption alert must be under 5000 characters.'),
});

const reviewSchema = z.object({
  decision: z.enum(['DISPATCHER_APPROVED', 'DISPATCHER_REJECTED']),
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

    const { disruptionText } = parsed.data;
    const result = await runDisruptionOptimizer(disruptionText);
    const db = getDB();

    const saved = await db.optimizationRuns.create({
      userId: req.user.id,
      disruptionText,
      ...result,
    });

    return res.status(201).json(saved);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id/review', async (req, res, next) => {
  try {
    const parsed = reviewSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const { id } = req.params;
    const { decision } = parsed.data;
    const db = getDB();

    const existing = await db.optimizationRuns.findByIdForUser(id, req.user.id);
    if (!existing) {
      return res.status(404).json({ error: 'Optimization run not found.' });
    }

    if (existing.status !== 'NEEDS_DISPATCHER_REVIEW') {
      return res.status(409).json({
        error: `Only escalated alerts in NEEDS_DISPATCHER_REVIEW can be reviewed (current: ${existing.status}).`,
      });
    }

    const updated = await db.optimizationRuns.updateStatus(id, req.user.id, decision);

    if (decision === 'DISPATCHER_APPROVED' && existing.shipmentId) {
      await db.shipments.updateStatus(existing.shipmentId, 'rerouted');
    }

    return res.status(200).json(updated);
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
