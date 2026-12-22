import { z } from 'zod';
import { STATUSES } from '../utils/pipeline.js';

const text = (label, max) =>
  z.string({ error: `${label} is required` }).trim().min(1, `${label} is required`).max(max, `${label} must be at most ${max} characters`);

// Forms send '' for a field left empty; treat that as "no value".
const emptyToNull = (schema) => z.preprocess((v) => (v === '' ? null : v), schema);

const isoDate = z.union([z.iso.date(), z.iso.datetime({ offset: true })], { error: 'Enter a valid date' });
const httpUrl = z.url({ protocol: /^https?$/, error: 'Enter a full link starting with http:// or https://' });

// bcrypt only reads the first 72 bytes, so longer passwords are refused.
const password = z
  .string({ error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .refine((v) => Buffer.byteLength(v) <= 72, 'Password is too long');

const email = z.preprocess((v) => (typeof v === 'string' ? v.trim().toLowerCase() : v), z.email('Enter a valid email'));

export const registerSchema = z.object({ name: text('Name', 60), email, password });
export const loginSchema = z.object({ email, password: z.string({ error: 'Password is required' }).min(1, 'Password is required') });

const applicationFields = {
  company: text('Company', 80),
  role: text('Role', 80),
  source: z.enum(['campus', 'referral', 'online', 'other']),
  ctcLpa: emptyToNull(z.number('CTC must be a number').min(0, 'CTC cannot be negative').max(500, 'CTC must be in lakhs per year').nullable()),
  deadline: emptyToNull(isoDate.nullable()),
  jobUrl: z.union([z.literal(''), httpUrl], { error: 'Enter a full link starting with http:// or https://' }),
  notes: z.string().trim().max(2000, 'Notes must be at most 2000 characters'),
};

const allFields = z.object(applicationFields);

export const createApplicationSchema = allFields.partial().required({ company: true, role: true });
export const updateApplicationSchema = allFields.partial();
export const statusSchema = z.object({ status: z.enum(STATUSES, 'Unknown status') });

export const createRoundSchema = z.object({
  title: text('Round name', 80),
  scheduledAt: z.iso.datetime({ offset: true, error: 'Enter a valid date and time' }),
  notes: z.string().trim().max(1000).optional(),
});
export const updateRoundSchema = createRoundSchema
  .partial()
  .extend({ result: z.enum(['pending', 'cleared', 'not_cleared']).optional() });

export const listQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  q: z.string().trim().max(80).optional(),
  sort: z.enum(['updated', 'deadline', 'company']).default('updated'),
});
