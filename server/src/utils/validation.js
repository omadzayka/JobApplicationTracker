// Validation rules for everything the API accepts.
// The server must never trust the browser: even though the React form checks
// the fields too, anyone can send a request directly with curl or Postman.
import { z } from 'zod';

export const STATUSES = ['Wishlist', 'Applied', 'Interview', 'Offer', 'Rejected'];
export const PRIORITIES = ['Low', 'Medium', 'High'];
export const WORK_MODES = ['On-site', 'Hybrid', 'Remote'];

/** Optional text field. An empty string is stored as NULL. */
const optionalText = (max) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters`)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional();

/** Optional link. Must start with http:// or https:// when filled in. */
const optionalUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), {
    message: 'Must be a link starting with http:// or https://',
  })
  .transform((v) => (v === '' ? null : v))
  .nullable()
  .optional();

/** Optional calendar date in YYYY-MM-DD format. */
const optionalDate = z
  .string()
  .trim()
  .refine((v) => v === '' || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), {
    message: 'Must be a date in YYYY-MM-DD format',
  })
  .transform((v) => (v === '' ? null : v))
  .nullable()
  .optional();

/** Optional date + time (anything JavaScript's Date can read, e.g. an ISO string). */
const optionalDateTime = z
  .string()
  .trim()
  .refine((v) => v === '' || !Number.isNaN(Date.parse(v)), {
    message: 'Must be a valid date and time',
  })
  .transform((v) => (v === '' ? null : new Date(v).toISOString()))
  .nullable()
  .optional();

const optionalEnum = (values) =>
  z
    .union([z.enum(values), z.literal('')])
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional();

const checklistItem = z.object({
  label: z.string().trim().min(1).max(100),
  done: z.boolean(),
});

// ---------- Auth ----------
export const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().trim().toLowerCase().email('Enter a valid email address').max(255),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

// ---------- Profile ----------
export const profileSchema = z.object({
  full_name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100).optional(),
  weekly_goal: z.coerce.number().int().min(0).max(100).optional(),
});

export const passwordSchema = z.object({
  current_password: z.string().min(1, 'Current password is required'),
  new_password: z.string().min(8, 'New password must be at least 8 characters').max(128),
});

export const deleteAccountSchema = z.object({
  password: z.string().min(1, 'Password is required'),
});

// ---------- Applications ----------
export const applicationSchema = z.object({
  company_name: z.string().trim().min(1, 'Company name is required').max(120),
  job_title: z.string().trim().min(1, 'Job title is required').max(120),
  status: z.enum(STATUSES).optional(),
  priority: z.enum(PRIORITIES).optional(),
  job_url: optionalUrl,
  salary_range: optionalText(60),
  location: optionalText(120),
  work_mode: optionalEnum(WORK_MODES),
  applied_date: optionalDate,
  next_interview_date: optionalDateTime,
  follow_up_date: optionalDate,
  contact_name: optionalText(120),
  contact_email: z
    .string()
    .trim()
    .refine((v) => v === '' || z.string().email().safeParse(v).success, {
      message: 'Enter a valid email address',
    })
    .transform((v) => (v === '' ? null : v.toLowerCase()))
    .nullable()
    .optional(),
  resume_url: optionalUrl,
  cover_letter_url: optionalUrl,
  notes: optionalText(10000),
  checklist: z.array(checklistItem).max(30).optional(),
});

// For updates every field is optional (e.g. dragging a card only sends `status`).
export const applicationUpdateSchema = applicationSchema.partial();