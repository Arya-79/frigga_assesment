import mongoose from 'mongoose';
import { STATUSES, TRANSITIONS } from '../utils/pipeline.js';

const roundSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 80 },
  scheduledAt: { type: Date, required: true },
  result: { type: String, enum: ['pending', 'cleared', 'not_cleared'], default: 'pending' },
  notes: { type: String, trim: true, maxlength: 1000, default: '' },
});

const historySchema = new mongoose.Schema(
  {
    status: { type: String, enum: STATUSES, required: true },
    at: { type: Date, default: Date.now },
  },
  { _id: false },
);

const applicationSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    company: { type: String, required: true, trim: true, maxlength: 80 },
    role: { type: String, required: true, trim: true, maxlength: 80 },
    source: { type: String, enum: ['campus', 'referral', 'online', 'other'], default: 'campus' },
    ctcLpa: { type: Number, min: 0, max: 500, default: null },
    deadline: { type: Date, default: null },
    jobUrl: { type: String, trim: true, default: '' },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },
    status: { type: String, enum: STATUSES, default: 'saved' },
    history: { type: [historySchema], default: [] },
    // Rounds are embedded because they are only ever read with their application.
    rounds: { type: [roundSchema], default: [] },
  },
  {
    timestamps: true,
    // Stops two simultaneous edits from silently overwriting each other.
    optimisticConcurrency: true,
    toJSON: {
      versionKey: false,
      transform(_doc, ret) {
        delete ret.owner;
        ret.nextStatuses = TRANSITIONS[ret.status];
        return ret;
      },
    },
  },
);

// Every query filters by owner first, then usually by status.
applicationSchema.index({ owner: 1, status: 1, updatedAt: -1 });

export const Application = mongoose.model('Application', applicationSchema);
