import express from 'express';
import { getDB } from '../db/index.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', requireAuth, async (req, res, next) => {
  try {
    const db = getDB();
    const shipments = await db.shipments.findAll();
    return res.status(200).json({ shipments });
  } catch (err) {
    return next(err);
  }
});

export default router;
