import mongoose from 'mongoose';
import { CATEGORIES, STATUSES } from '../utils/constants.js';

const timelineSchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    byName: String,
    note: String,
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const complaintSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    category: { type: String, enum: CATEGORIES, required: true },
    ward: { type: Number, required: true, min: 1 },
    address: { type: String, required: true, trim: true, maxlength: 200 },
    image: String,
    status: { type: String, enum: STATUSES, default: 'open' },
    level: { type: Number, default: 0, min: 0, max: 2 },
    dueAt: { type: Date, required: true },
    priority: { type: Number, default: 0 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    reporters: [
      {
        _id: false,
        user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        at: { type: Date, default: Date.now },
      },
    ],
    resolvedAt: Date,
    timeline: [timelineSchema],
  },
  { timestamps: true }
);

complaintSchema.index({ status: 1, priority: -1 });
complaintSchema.index({ category: 1, ward: 1, status: 1 });
complaintSchema.index({ 'reporters.user': 1 });

export default mongoose.model('Complaint', complaintSchema);
