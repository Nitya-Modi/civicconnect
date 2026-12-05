import Complaint from '../models/Complaint.js';
import { ACTIVE, MAX_LEVEL } from '../utils/constants.js';
import { dueDateFor, scoreComplaint } from './priority.js';

const LEVEL_NAMES = ['ward officer', 'department head', 'admin'];

export async function runEscalation(now = new Date()) {
  const overdue = await Complaint.find({
    status: { $in: ACTIVE },
    level: { $lt: MAX_LEVEL },
    dueAt: { $lte: now },
  });

  for (const c of overdue) {
    c.level += 1;
    c.dueAt = dueDateFor(c.category, now, c.level === 1 ? 0.5 : 0.25);
    c.timeline.push({
      action: 'escalated',
      byName: 'System',
      note: `SLA missed. Moved to ${LEVEL_NAMES[c.level]}.`,
      at: now,
    });
    c.priority = scoreComplaint(c, now);
    await c.save();
  }
  return overdue.length;
}

export async function refreshPriorities(now = new Date()) {
  const active = await Complaint.find({ status: { $in: ACTIVE } }).select(
    'category createdAt reporters level priority'
  );
  const ops = [];
  for (const c of active) {
    const next = scoreComplaint(c, now);
    if (next !== c.priority) {
      ops.push({ updateOne: { filter: { _id: c._id }, update: { $set: { priority: next } } } });
    }
  }
  if (ops.length) await Complaint.bulkWrite(ops);
  return ops.length;
}
