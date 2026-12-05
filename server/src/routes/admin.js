import { Router } from 'express';
import { z } from 'zod';
import Complaint from '../models/Complaint.js';
import User from '../models/User.js';
import { protect, allow } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { CATEGORIES, WARD_COUNT } from '../utils/constants.js';

const router = Router();
router.use(protect, allow('admin'));

const officerSchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    email: z.string().trim().email(),
    password: z.string().min(6).max(72),
    department: z.enum(CATEGORIES),
    rank: z.enum(['ward', 'head']),
    ward: z.coerce.number().int().min(1).max(WARD_COUNT).optional(),
  })
  .refine((o) => o.rank === 'head' || o.ward, { message: 'ward officers need a ward', path: ['ward'] });

router.get('/stats', async (_req, res, next) => {
  try {
    const now = new Date();
    const since = new Date(now.getTime() - 13 * 24 * 3600 * 1000);
    since.setHours(0, 0, 0, 0);
    const active = { status: { $in: ['open', 'in_progress'] } };

    const [byStatus, byCategory, resolution, escalated, byWard, created, resolved, overdue, top] =
      await Promise.all([
        Complaint.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]),
        Complaint.aggregate([
          {
            $group: {
              _id: '$category',
              total: { $sum: 1 },
              active: { $sum: { $cond: [{ $ne: ['$status', 'resolved'] }, 1, 0] } },
              escalated: { $sum: { $cond: [{ $gt: ['$level', 0] }, 1, 0] } },
            },
          },
        ]),
        Complaint.aggregate([
          { $match: { status: 'resolved', resolvedAt: { $exists: true } } },
          { $group: { _id: null, avgMs: { $avg: { $subtract: ['$resolvedAt', '$createdAt'] } } } },
        ]),
        Complaint.countDocuments({ level: { $gt: 0 } }),
        Complaint.aggregate([
          { $match: active },
          { $group: { _id: '$ward', n: { $sum: 1 } } },
          { $sort: { _id: 1 } },
        ]),
        Complaint.aggregate([
          { $match: { createdAt: { $gte: since } } },
          { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, n: { $sum: 1 } } },
        ]),
        Complaint.aggregate([
          { $match: { resolvedAt: { $gte: since } } },
          { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$resolvedAt' } }, n: { $sum: 1 } } },
        ]),
        Complaint.countDocuments({ ...active, dueAt: { $lt: now } }),
        Complaint.find(active).sort({ priority: -1 }).limit(5).select('title category ward priority level dueAt').lean(),
      ]);

    const statusCounts = { open: 0, in_progress: 0, resolved: 0 };
    byStatus.forEach((s) => (statusCounts[s._id] = s.n));
    const total = Object.values(statusCounts).reduce((a, b) => a + b, 0);

    const createdMap = Object.fromEntries(created.map((d) => [d._id, d.n]));
    const resolvedMap = Object.fromEntries(resolved.map((d) => [d._id, d.n]));
    const days = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(since.getTime() + i * 24 * 3600 * 1000);
      const key = d.toLocaleDateString('en-CA');
      days.push({ date: key, created: createdMap[key] || 0, resolved: resolvedMap[key] || 0 });
    }

    res.json({
      total,
      status: statusCounts,
      overdue,
      escalationRate: total ? Math.round((escalated / total) * 100) : 0,
      avgResolutionHours: resolution[0] ? Math.round(resolution[0].avgMs / 36e5) : null,
      byCategory: byCategory.map((c) => ({ category: c._id, ...c, _id: undefined })),
      byWard: byWard.map((w) => ({ ward: w._id, active: w.n })),
      days,
      top,
    });
  } catch (err) {
    next(err);
  }
});

router.get('/officers', async (_req, res, next) => {
  try {
    const officers = await User.find({ role: 'officer' }).sort({ department: 1, rank: 1, ward: 1 });
    res.json({ officers });
  } catch (err) {
    next(err);
  }
});

router.post('/officers', validate(officerSchema), async (req, res, next) => {
  try {
    const officer = await User.create({
      ...req.body,
      ward: req.body.rank === 'head' ? undefined : req.body.ward,
      role: 'officer',
    });
    res.status(201).json({ officer });
  } catch (err) {
    next(err);
  }
});

router.delete('/officers/:id', async (req, res, next) => {
  try {
    await User.deleteOne({ _id: req.params.id, role: 'officer' });
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
