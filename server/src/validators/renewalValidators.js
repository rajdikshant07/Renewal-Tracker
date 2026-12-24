import { z } from 'zod';
import { RENEWAL_TYPES, BILLING_CYCLES } from '../models/Renewal.js';
import { toUtcDateOnly } from '../utils/renewalDate.js';

const expiryDateField = z
  .string({ message: 'Expiry date is required' })
  .trim()
  .min(1, 'Expiry date is required')
  .refine((value) => toUtcDateOnly(value) !== null, {
    message: 'Enter a valid date (YYYY-MM-DD)',
  });

const baseFields = {
  name: z
    .string({ message: 'Name is required' })
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  type: z.enum(RENEWAL_TYPES, {
    message: `Type must be one of: ${RENEWAL_TYPES.join(', ')}`,
  }),
  vendor: z
    .string({ message: 'Vendor must be text' })
    .trim()
    .max(100, 'Vendor must be at most 100 characters')
    .optional(),
  owner: z
    .string({ message: 'Owner is required' })
    .trim()
    .min(2, 'Owner must be at least 2 characters')
    .max(50, 'Owner must be at most 50 characters'),
  cost: z
    .number({ message: 'Cost must be a number' })
    .finite('Cost must be a valid number')
    .min(0, 'Cost cannot be negative')
    .optional(),
  billingCycle: z.enum(BILLING_CYCLES, {
    message: `Billing cycle must be one of: ${BILLING_CYCLES.join(', ')}`,
  }),
  expiryDate: expiryDateField,
  notes: z
    .string({ message: 'Notes must be text' })
    .trim()
    .max(500, 'Notes must be at most 500 characters')
    .optional(),
};

export const createRenewalSchema = z.object({
  ...baseFields,
  vendor: baseFields.vendor.default(''),
  cost: baseFields.cost.default(0),
  notes: baseFields.notes.default(''),
});

export const updateRenewalSchema = z
  .object({
    name: baseFields.name.optional(),
    type: baseFields.type.optional(),
    vendor: baseFields.vendor,
    owner: baseFields.owner.optional(),
    cost: baseFields.cost,
    billingCycle: baseFields.billingCycle.optional(),
    expiryDate: expiryDateField.optional(),
    notes: baseFields.notes,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const listRenewalsQuerySchema = z.object({
  search: z.string().trim().max(100, 'Search query is too long').optional(),
  type: z
    .enum(RENEWAL_TYPES, {
      message: `Type must be one of: ${RENEWAL_TYPES.join(', ')}`,
    })
    .optional(),
  status: z
    .enum(['expired', 'due-soon', 'active'], {
      message: 'Status must be one of: expired, due-soon, active',
    })
    .optional(),
  sort: z
    .enum(['expiryDate', 'cost', 'name'], {
      message: 'Sort must be one of: expiryDate, cost, name',
    })
    .default('expiryDate'),
  order: z
    .enum(['asc', 'desc'], {
      message: 'Order must be asc or desc',
    })
    .default('asc'),
  page: z.coerce
    .number({ message: 'Page must be a number' })
    .int('Page must be a whole number')
    .min(1, 'Page must be at least 1')
    .default(1),
  limit: z.coerce
    .number({ message: 'Limit must be a number' })
    .int('Limit must be a whole number')
    .min(1, 'Limit must be at least 1')
    .max(50, 'Limit cannot exceed 50')
    .default(10),
});
