import mongoose from 'mongoose';
import { Renewal } from '../models/Renewal.js';
import { AppError } from '../utils/AppError.js';
import {
  toUtcDateOnly,
  formatUtcDateOnly,
  getStatusBoundaries,
  computeRenewalStatus,
  advanceExpiryDate,
  escapeRegex,
} from '../utils/renewalDate.js';

function assertValidObjectId(id) {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError(400, 'Invalid renewal ID');
  }
}

export function serializeRenewal(renewal, referenceDate = new Date()) {
  return {
    id: renewal._id.toString(),
    name: renewal.name,
    type: renewal.type,
    vendor: renewal.vendor || '',
    owner: renewal.owner,
    cost: renewal.cost ?? 0,
    billingCycle: renewal.billingCycle,
    expiryDate: formatUtcDateOnly(renewal.expiryDate),
    status: computeRenewalStatus(renewal.expiryDate, referenceDate),
    notes: renewal.notes || '',
    createdAt: renewal.createdAt,
    updatedAt: renewal.updatedAt,
  };
}

export async function listRenewals(req, res) {
  const { search, type, status, sort, order, page, limit } = req.validatedQuery;
  const referenceDate = new Date();
  const filter = { user: req.user._id };

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { vendor: regex }];
  }

  if (type) {
    filter.type = type;
  }

  if (status) {
    const { todayUtc, dueSoonEndUtc } = getStatusBoundaries(referenceDate);
    if (status === 'expired') {
      filter.expiryDate = { $lt: todayUtc };
    } else if (status === 'due-soon') {
      filter.expiryDate = { $gte: todayUtc, $lte: dueSoonEndUtc };
    } else if (status === 'active') {
      filter.expiryDate = { $gt: dueSoonEndUtc };
    }
  }

  const sortDirection = order === 'desc' ? -1 : 1;
  const sortSpec = { [sort]: sortDirection, _id: 1 };
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Renewal.find(filter).sort(sortSpec).skip(skip).limit(limit),
    Renewal.countDocuments(filter),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return res.status(200).json({
    data: items.map((item) => serializeRenewal(item, referenceDate)),
    meta: {
      page,
      limit,
      total,
      totalPages,
    },
  });
}

export async function getRenewalSummary(req, res) {
  const referenceDate = new Date();
  const renewals = await Renewal.find({ user: req.user._id })
    .select('expiryDate cost billingCycle')
    .lean();

  let expired = 0;
  let dueSoon = 0;
  let active = 0;
  let yearlyCost = 0;

  for (const item of renewals) {
    const status = computeRenewalStatus(item.expiryDate, referenceDate);
    if (status === 'expired') expired += 1;
    else if (status === 'due-soon') dueSoon += 1;
    else active += 1;

    const cost = item.cost ?? 0;
    if (item.billingCycle === 'monthly') {
      yearlyCost += cost * 12;
    } else if (item.billingCycle === 'yearly') {
      yearlyCost += cost;
    }
  }

  return res.status(200).json({
    data: {
      expired,
      dueSoon,
      active,
      total: renewals.length,
      yearlyCost: Math.round(yearlyCost * 100) / 100,
    },
  });
}

export async function createRenewal(req, res) {
  const renewal = await Renewal.create({
    user: req.user._id,
    name: req.body.name,
    type: req.body.type,
    vendor: req.body.vendor,
    owner: req.body.owner,
    cost: req.body.cost,
    billingCycle: req.body.billingCycle,
    expiryDate: toUtcDateOnly(req.body.expiryDate),
    notes: req.body.notes,
  });

  return res.status(201).json({
    data: serializeRenewal(renewal),
  });
}

export async function getRenewal(req, res) {
  assertValidObjectId(req.params.id);

  const renewal = await Renewal.findOne({ _id: req.params.id, user: req.user._id });
  if (!renewal) {
    throw new AppError(404, 'Renewal not found');
  }

  return res.status(200).json({
    data: serializeRenewal(renewal),
  });
}

export async function updateRenewal(req, res) {
  assertValidObjectId(req.params.id);

  const updates = {};
  const allowedFields = ['name', 'type', 'vendor', 'owner', 'cost', 'billingCycle', 'notes'];
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }
  if (req.body.expiryDate !== undefined) {
    updates.expiryDate = toUtcDateOnly(req.body.expiryDate);
  }

  const renewal = await Renewal.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    updates,
    { returnDocument: 'after', runValidators: true }
  );

  if (!renewal) {
    throw new AppError(404, 'Renewal not found');
  }

  return res.status(200).json({
    data: serializeRenewal(renewal),
  });
}

export async function deleteRenewal(req, res) {
  assertValidObjectId(req.params.id);

  const deleted = await Renewal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!deleted) {
    throw new AppError(404, 'Renewal not found');
  }

  return res.status(204).send();
}

export async function renewRenewal(req, res) {
  assertValidObjectId(req.params.id);

  const renewal = await Renewal.findOne({ _id: req.params.id, user: req.user._id });
  if (!renewal) {
    throw new AppError(404, 'Renewal not found');
  }

  if (renewal.billingCycle === 'one-time') {
    throw new AppError(400, 'One-time renewals cannot be renewed');
  }

  renewal.expiryDate = advanceExpiryDate(renewal.expiryDate, renewal.billingCycle);
  await renewal.save();

  return res.status(200).json({
    data: serializeRenewal(renewal),
  });
}
