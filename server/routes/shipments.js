import express from 'express';
import { z } from 'zod';
import { getDB } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

const createShipmentSchema = z.object({
  shipmentId: z
    .string()
    .trim()
    .min(3, 'Shipment ID is required (e.g. SHP-206)')
    .max(24)
    .optional(),
  customerName: z.string().trim().min(2, 'Customer name is required').max(120),
  cargoName: z.string().trim().min(2, 'Cargo name is required').max(120),
  packageValue: z.coerce.number().min(0).max(1000000),
  origin: z.string().trim().min(2).max(120).default('Central Depot'),
  destination: z.string().trim().min(2, 'Destination is required').max(160),
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
  driverName: z.string().trim().min(2, 'Driver name is required').max(100),
  status: z.enum(['in_transit', 'delayed', 'rerouted', 'delivered', 'cancelled']).default('in_transit'),
  slaMinutes: z.coerce.number().int().min(0).max(1440).default(30),
});

const updateShipmentSchema = z
  .object({
    status: z.enum(['in_transit', 'delayed', 'rerouted', 'delivered', 'cancelled']).optional(),
    driverName: z.string().trim().min(2).max(100).optional(),
    slaMinutes: z.coerce.number().int().min(0).max(1440).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update (status, driverName, or slaMinutes).',
  });

router.use(requireAuth);

router.get('/', async (req, res, next) => {
  try {
    const db = getDB();
    const shipments = await db.shipments.findAll();
    return res.status(200).json({ shipments });
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const parsed = createShipmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const db = getDB();
    const generatedId =
      parsed.data.shipmentId?.toUpperCase() ||
      `SHP-${Math.floor(300 + Math.random() * 699)}`;

    const existing = await db.shipments.findByIdentifier(generatedId);
    if (existing) {
      return res.status(409).json({ error: `Shipment ID ${generatedId} already exists.` });
    }

    const created = await db.shipments.create({
      ...parsed.data,
      shipmentId: generatedId,
    });

    return res.status(201).json(created);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const parsed = updateShipmentSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const db = getDB();
    const updated = await db.shipments.update(req.params.id, parsed.data);
    if (!updated) {
      return res.status(404).json({ error: 'Shipment not found.' });
    }

    return res.status(200).json(updated);
  } catch (err) {
    return next(err);
  }
});

export default router;
