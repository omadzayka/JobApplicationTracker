// /api/applications — create, read, update and delete (CRUD) job applications.
// Every query filters by user_id = req.userId, so a user can only ever see
// and change their own records. Someone else's id simply returns 404.
import { Router } from 'express';
import { query, withTransaction } from '../db/pool.js';
import { validate } from '../middleware/validate.js';
import {
  applicationSchema,
  applicationUpdateSchema,
  STATUSES,
  PRIORITIES,
} from '../utils/validation.js';
import { HttpError } from '../utils/httpError.js';

const router = Router();

// Columns the client is allowed to write.
const WRITABLE_FIELDS = [
  'company_name',
  'job_title',
  'status',
  'priority',
  'job_url',
  'salary_range',
  'location',
  'work_mode',
  'applied_date',
  'next_interview_date',
  'follow_up_date',
  'contact_name',
  'contact_email',
  'resume_url',
  'cover_letter_url',
  'notes',
  'checklist',
];

// Whitelist for ?sort= so users cannot inject SQL through the sort parameter.
const SORTABLE = {
  applied_date: 'applied_date',
  company_name: 'lower(company_name)',
  job_title: 'lower(job_title)',
  status: 'status',
  priority: 'priority',
  next_interview_date: 'next_interview_date',
  updated_at: 'updated_at',
  created_at: 'created_at',
};

/** Default checklist for new applications (shown on the detail page). */
const DEFAULT_CHECKLIST = [
  { label: 'Research the company', done: false },
  { label: 'Tailor resume / CV', done: false },
  { label: 'Write cover letter', done: false },
  { label: 'Send follow-up email', done: false },
  { label: 'Prepare interview answers', done: false },
];

function parseId(raw) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new HttpError(404, 'Application not found');
  return id;
}

/** Turns the value into what Postgres expects (JSONB needs a JSON string). */
function toDbValue(field, value) {
  return field === 'checklist' ? JSON.stringify(value) : value;
}

// GET /api/applications?search=&status=&priority=&sort=&order=
router.get('/', async (req, res) => {
  const { search, status, priority, sort = 'updated_at', order = 'desc' } = req.query;

  const where = ['user_id = $1'];
  const params = [req.userId];

  if (typeof search === 'string' && search.trim()) {
    params.push(`%${search.trim()}%`);
    const p = `$${params.length}`;
    where.push(`(company_name ILIKE ${p} OR job_title ILIKE ${p} OR location ILIKE ${p})`);
  }

  if (typeof status === 'string' && status) {
    const list = status.split(',').filter((s) => STATUSES.includes(s));
    if (list.length) {
      params.push(list);
      where.push(`status = ANY($${params.length}::application_status[])`);
    }
  }

  if (typeof priority === 'string' && PRIORITIES.includes(priority)) {
    params.push(priority);
    where.push(`priority = $${params.length}`);
  }

  const sortColumn = SORTABLE[sort] || SORTABLE.updated_at;
  const direction = String(order).toLowerCase() === 'asc' ? 'ASC' : 'DESC';

  const { rows } = await query(
    `SELECT * FROM applications
      WHERE ${where.join(' AND ')}
      ORDER BY ${sortColumn} ${direction} NULLS LAST, id DESC`,
    params,
  );
  res.json({ applications: rows });
});

// GET /api/applications/:id  — one application plus its status timeline
router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const { rows } = await query('SELECT * FROM applications WHERE id = $1 AND user_id = $2', [
    id,
    req.userId,
  ]);
  if (!rows[0]) throw new HttpError(404, 'Application not found');

  const events = await query(
    `SELECT id, from_status, to_status, created_at
       FROM application_events
      WHERE application_id = $1
      ORDER BY created_at ASC, id ASC`,
    [id],
  );
  res.json({ application: rows[0], events: events.rows });
});

// POST /api/applications
router.post('/', validate(applicationSchema), async (req, res) => {
  const data = {
    status: 'Applied',
    priority: 'Medium',
    checklist: DEFAULT_CHECKLIST,
    ...req.body,
  };
  // Default the applied date to today when the job was actually applied to.
  if (data.applied_date === undefined && data.status !== 'Wishlist') {
    data.applied_date = new Date().toISOString().slice(0, 10);
  }

  const fields = WRITABLE_FIELDS.filter((f) => data[f] !== undefined);
  const values = fields.map((f) => toDbValue(f, data[f]));
  const placeholders = fields.map((_, i) => `$${i + 2}`);

  const application = await withTransaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO applications (user_id, ${fields.join(', ')})
       VALUES ($1, ${placeholders.join(', ')})
       RETURNING *`,
      [req.userId, ...values],
    );
    await client.query(
      'INSERT INTO application_events (application_id, from_status, to_status) VALUES ($1, NULL, $2)',
      [rows[0].id, rows[0].status],
    );
    return rows[0];
  });

  res.status(201).json({ application });
});

// PATCH /api/applications/:id  — update only the fields that were sent
async function updateApplication(req, res) {
  const id = parseId(req.params.id);
  const fields = WRITABLE_FIELDS.filter((f) => req.body[f] !== undefined);
  if (fields.length === 0) throw new HttpError(400, 'No fields to update');

  const application = await withTransaction(async (client) => {
    // FOR UPDATE locks the row so two quick status changes cannot interleave.
    const current = await client.query(
      'SELECT status FROM applications WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [id, req.userId],
    );
    if (!current.rows[0]) throw new HttpError(404, 'Application not found');
    const previousStatus = current.rows[0].status;

    const sets = fields.map((f, i) => `${f} = $${i + 3}`);
    const values = fields.map((f) => toDbValue(f, req.body[f]));
    const { rows } = await client.query(
      `UPDATE applications
          SET ${sets.join(', ')}, updated_at = now()
        WHERE id = $1 AND user_id = $2
        RETURNING *`,
      [id, req.userId, ...values],
    );

    const updated = rows[0];
    if (updated.status !== previousStatus) {
      await client.query(
        'INSERT INTO application_events (application_id, from_status, to_status) VALUES ($1, $2, $3)',
        [id, previousStatus, updated.status],
      );
      // Moving out of the wishlist means you just applied: fill in the date if empty.
      if (previousStatus === 'Wishlist' && !updated.applied_date) {
        const r = await client.query(
          'UPDATE applications SET applied_date = CURRENT_DATE WHERE id = $1 RETURNING *',
          [id],
        );
        return r.rows[0];
      }
    }
    return updated;
  });

  res.json({ application });
}

router.patch('/:id', validate(applicationUpdateSchema), updateApplication);
router.put('/:id', validate(applicationUpdateSchema), updateApplication);

// DELETE /api/applications/:id
router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const { rowCount } = await query('DELETE FROM applications WHERE id = $1 AND user_id = $2', [
    id,
    req.userId,
  ]);
  if (rowCount === 0) throw new HttpError(404, 'Application not found');
  res.status(204).end();
});

export default router;
