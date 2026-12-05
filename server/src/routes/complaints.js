import { Router } from 'express';
import { z } from 'zod';
import Complaint from '../models/Complaint.js';
import { protect, allow } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import upload from '../middleware/upload.js';
import AppError from '../utils/AppError.js';
import { CATEGORIES, WARD_COUNT } from '../utils/constants.js';
import { dueDateFor, scoreComplaint } from '../services/priority.js';
import { findSimilar } from '../services/duplicates.js';
import { visibleFilter, canAct } from '../services/access.js';

const router = Router();
router.use(protect);

const draftSchema = z.object({
  title: z.string().trim().min(5, 'is too short').max(120),
  description: z.string().trim().min(15, 'needs a little more detail').max(2000),
  category: z.enum(CATEGORIES),
  ward: z.coerce.number().int().min(1).max(WARD_COUNT),
  address: z.string().trim().min(5).max(200),
});

const createSchema = draftSchema.extend({
  mergeInto: z.string().regex(/^[a-f\d]{24}$/i).optional(),
});

const statusSchema = z.object({
  status: z.enum(['in_progress', 'resolved']),
  note: z.string().trim().max(500).optional(),
});

const reopenSchema = z.object({
  reason: z.string().trim().min(10, 'tell us what is still wrong').max(500),
});

const SORTS = {
  priority: { priority: -1 },
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  due: { dueAt: 1 },
};

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

router.get('/', async (req, res, next) => {
  try {
    const { status, category, ward, q, sort = 'priority', overdue } = req.query;
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(parseInt(req.query.limit) || 15, 50);

    const filter = visibleFilter(req.user);
    if (status && ['open', 'in_progress', 'resolved'].includes(status)) filter.status = status;
    if (status === 'active') filter.status = { $in: ['open', 'in_progress'] };
    if (category && CATEGORIES.includes(category) && !filter.category) filter.category = category;
    if (ward && !filter.ward) filter.ward = Number(ward);
    if (q) {
      const rx = new RegExp(escapeRegex(q.slice(0, 60)), 'i');
      filter.$or = [{ title: rx }, { address: rx }];
    }
    if (overdue === 'true') {
      filter.dueAt = { $lt: new Date() };
      filter.status = { $in: ['open', 'in_progress'] };
    }

    const [items, total] = await Promise.all([
      Complaint.find(filter)
        .sort(SORTS[sort] || SORTS.priority)
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-timeline -description')
        .lean(),
      Complaint.countDocuments(filter),
    ]);

    const slim = items.map(({ reporters, ...c }) => ({ ...c, reporterCount: reporters.length }));
    res.json({ items: slim, total, page, pages: Math.ceil(total / limit) || 1 });
  } catch (err) {
    next(err);
  }
});

router.post('/similar', allow('citizen'), validate(draftSchema), async (req, res, next) => {
  try {
    res.json({ matches: await findSimilar(req.body) });
  } catch (err) {
    next(err);
  }
});

router.post('/', allow('citizen'), upload.single('image'), validate(createSchema), async (req, res, next) => {
  try {
    const { mergeInto, ...data } = req.body;
    const me = req.user;

    if (mergeInto) {
      const existing = await Complaint.findOne({ _id: mergeInto, status: { $in: ['open', 'in_progress'] } });
      if (!existing) throw new AppError(404, 'That complaint is no longer open');
      if (existing.reporters.some((r) => r.user.equals(me._id))) {
        throw new AppError(409, 'You have already reported this issue');
      }
      existing.reporters.push({ user: me._id });
      existing.timeline.push({ action: 'also_reported', by: me._id, byName: me.name });
      existing.priority = scoreComplaint(existing);
      await existing.save();
      return res.json({ complaint: existing, merged: true });
    }

    const now = new Date();
    const complaint = new Complaint({
      ...data,
      image: req.file ? `/uploads/${req.file.filename}` : undefined,
      createdBy: me._id,
      reporters: [{ user: me._id }],
      dueAt: dueDateFor(data.category, now),
      timeline: [{ action: 'filed', by: me._id, byName: me.name, at: now }],
      createdAt: now,
    });
    complaint.priority = scoreComplaint(complaint, now);
    await complaint.save();
    res.status(201).json({ complaint, merged: false });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const complaint = await Complaint.findOne({ _id: req.params.id, ...visibleFilter(req.user) })
      .populate('createdBy', 'name')
      .lean();
    if (!complaint) throw new AppError(404, 'Complaint not found');

    const reporterCount = complaint.reporters.length;
    const isOwner = complaint.createdBy._id.equals(req.user._id);
    res.json({
      complaint: { ...complaint, reporters: undefined, reporterCount },
      canAct: canAct(req.user, complaint),
      canReopen:
        req.user.role === 'citizen' &&
        complaint.status === 'resolved' &&
        Date.now() - new Date(complaint.resolvedAt).getTime() < 7 * 24 * 3600 * 1000,
      isOwner,
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/:id/status', allow('officer', 'admin'), validate(statusSchema), async (req, res, next) => {
  try {
    const { status, note } = req.body;
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) throw new AppError(404, 'Complaint not found');
    if (!canAct(req.user, complaint)) throw new AppError(403, 'This complaint is not in your queue');
    if (complaint.status === 'resolved') throw new AppError(400, 'This complaint is already resolved');
    if (status === complaint.status) throw new AppError(400, `Already marked ${status.replace('_', ' ')}`);
    if (status === 'resolved' && (!note || note.length < 5)) {
      throw new AppError(400, 'Add a short note on what was done before resolving');
    }

    complaint.status = status;
    if (status === 'resolved') {
      complaint.resolvedAt = new Date();
      complaint.priority = 0;
    }
    complaint.timeline.push({
      action: status === 'resolved' ? 'resolved' : 'started',
      by: req.user._id,
      byName: req.user.name,
      note,
    });
    await complaint.save();
    res.json({ complaint });
  } catch (err) {
    next(err);
  }
});

router.post('/:id/reopen', allow('citizen'), validate(reopenSchema), async (req, res, next) => {
  try {
    const complaint = await Complaint.findOne({ _id: req.params.id, 'reporters.user': req.user._id });
    if (!complaint) throw new AppError(404, 'Complaint not found');
    if (complaint.status !== 'resolved') throw new AppError(400, 'Only resolved complaints can be reopened');
    if (Date.now() - complaint.resolvedAt.getTime() > 7 * 24 * 3600 * 1000) {
      throw new AppError(400, 'The 7-day window to reopen has passed. Please file a new complaint.');
    }

    complaint.status = 'open';
    complaint.resolvedAt = undefined;
    complaint.level = Math.min(complaint.level + 1, 2);
    complaint.dueAt = dueDateFor(complaint.category, new Date(), 0.5);
    complaint.timeline.push({
      action: 'reopened',
      by: req.user._id,
      byName: req.user.name,
      note: req.body.reason,
    });
    complaint.priority = scoreComplaint(complaint);
    await complaint.save();
    res.json({ complaint });
  } catch (err) {
    next(err);
  }
});

export default router;
