import Complaint from '../models/Complaint.js';
import { ACTIVE } from '../utils/constants.js';

const STOP = new Set([
  'the', 'a', 'an', 'is', 'are', 'in', 'on', 'at', 'of', 'to', 'and', 'for', 'near',
  'since', 'from', 'with', 'has', 'have', 'been', 'this', 'that', 'it', 'please', 'there',
]);

function tokens(text) {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2 && !STOP.has(w))
  );
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0;
  let shared = 0;
  for (const t of a) if (b.has(t)) shared++;
  return shared / (a.size + b.size - shared);
}

export async function findSimilar({ category, ward, title, description, address }) {
  const since = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000);
  const pool = await Complaint.find({
    category,
    ward,
    status: { $in: ACTIVE },
    createdAt: { $gte: since },
  })
    .select('title description address status createdAt reporters')
    .limit(50)
    .lean();

  const probe = tokens(`${title} ${description} ${address}`);

  return pool
    .map((c) => ({
      complaint: c,
      score: jaccard(probe, tokens(`${c.title} ${c.description} ${c.address}`)),
    }))
    .filter((m) => m.score >= 0.22)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map(({ complaint, score }) => ({
      _id: complaint._id,
      title: complaint.title,
      address: complaint.address,
      status: complaint.status,
      createdAt: complaint.createdAt,
      reportCount: complaint.reporters.length,
      match: Math.round(score * 100),
    }));
}
