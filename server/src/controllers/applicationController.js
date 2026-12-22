import mongoose from 'mongoose';
import { Application } from '../models/Application.js';
import { AppError } from '../utils/AppError.js';
import { canMove, CLOSED_STATUSES, STATUSES } from '../utils/pipeline.js';

const SORTS = {
  updated: { updatedAt: -1 },
  company: { company: 1 },
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Filtering by owner means another user's id looks the same as a missing one.
async function findOwned(req) {
  const { id } = req.params;
  const application = mongoose.isValidObjectId(id)
    ? await Application.findOne({ _id: id, owner: req.user._id })
    : null;
  if (!application) throw new AppError(404, 'Application not found');
  return application;
}

function findRound(application, roundId) {
  const round = application.rounds.id(roundId);
  if (!round) throw new AppError(404, 'Round not found');
  return round;
}

export async function list(req, res) {
  const { status, q, sort } = res.locals.query;
  const filter = { owner: req.user._id };
  if (status) filter.status = status;
  if (q) {
    const pattern = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ company: pattern }, { role: pattern }];
  }

  const query = Application.find(filter);
  if (sort === 'company') query.collation({ locale: 'en', strength: 2 });
  const applications = await query.sort(SORTS[sort] ?? SORTS.updated);

  // MongoDB sorts null dates first; applications with no deadline belong last.
  if (sort === 'deadline') {
    const time = (a) => a.deadline?.getTime() ?? Number.MAX_SAFE_INTEGER;
    applications.sort((a, b) => time(a) - time(b));
  }
  res.json({ applications });
}

export async function create(req, res) {
  const application = await Application.create({
    ...req.body,
    owner: req.user._id,
    history: [{ status: 'saved' }],
  });
  res.status(201).json({ application });
}

export async function getOne(req, res) {
  res.json({ application: await findOwned(req) });
}

export async function update(req, res) {
  const application = await findOwned(req);
  application.set(req.body);
  await application.save();
  res.json({ application });
}

export async function remove(req, res) {
  const application = await findOwned(req);
  await application.deleteOne();
  res.status(204).end();
}

export async function changeStatus(req, res) {
  const application = await findOwned(req);
  const { status } = req.body;
  if (!canMove(application.status, status)) {
    throw new AppError(409, `Cannot move from ${application.status} to ${status}`);
  }
  application.status = status;
  application.history.push({ status });
  await application.save();
  res.json({ application });
}

export async function addRound(req, res) {
  const application = await findOwned(req);
  if (CLOSED_STATUSES.includes(application.status)) {
    throw new AppError(409, 'This application is closed, so rounds cannot be added');
  }
  application.rounds.push(req.body);
  await application.save();
  res.status(201).json({ application });
}

export async function updateRound(req, res) {
  const application = await findOwned(req);
  findRound(application, req.params.roundId).set(req.body);
  await application.save();
  res.json({ application });
}

export async function removeRound(req, res) {
  const application = await findOwned(req);
  findRound(application, req.params.roundId).deleteOne();
  await application.save();
  res.json({ application });
}

export async function stats(req, res) {
  const owner = req.user._id;
  const now = new Date();
  // Deadlines are stored as midnight UTC of a calendar day, so compare by day:
  // something due today must still count as upcoming.
  const today = new Date(`${now.toISOString().slice(0, 10)}T00:00:00Z`);
  const weekAhead = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [grouped, deadlines, rounds] = await Promise.all([
    Application.aggregate([
      { $match: { owner } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    // Only 'saved' applications still need to be submitted before a deadline.
    Application.find({ owner, status: 'saved', deadline: { $gte: today, $lte: weekAhead } })
      .sort({ deadline: 1 })
      .select('company role deadline status'),
    Application.aggregate([
      { $match: { owner, status: { $nin: CLOSED_STATUSES } } },
      { $unwind: '$rounds' },
      { $match: { 'rounds.result': 'pending', 'rounds.scheduledAt': { $gte: now } } },
      { $sort: { 'rounds.scheduledAt': 1 } },
      { $limit: 5 },
      { $project: { company: 1, role: 1, title: '$rounds.title', scheduledAt: '$rounds.scheduledAt' } },
    ]),
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const { _id, count } of grouped) byStatus[_id] = count;

  res.json({
    byStatus,
    total: grouped.reduce((sum, g) => sum + g.count, 0),
    upcomingDeadlines: deadlines,
    upcomingRounds: rounds,
  });
}
