// /api/stats — numbers for the dashboard (KPI cards, chart, upcoming lists).
// The dashboard refetches this after every create / update / delete, which is
// how the proposal's "state synchronization" challenge is solved.
import { Router } from 'express';
import { query } from '../db/pool.js';
import { STATUSES } from '../utils/validation.js';

const router = Router();

/** Percentage rounded to one decimal; 0 when there is nothing to divide by. */
export function rate(part, whole) {
  return whole > 0 ? Math.round((part / whole) * 1000) / 10 : 0;
}

/**
 * Pure function that turns status counts into the dashboard metrics.
 * Kept separate from the database code so it is easy to unit test.
 *
 * Definitions (also written in docs/API.md):
 *  - sent           = every application except Wishlist (those are not sent yet)
 *  - responseRate   = (Interview + Offer + Rejected) / sent  -> "did the company answer?"
 *  - interviewRate  = (Interview + Offer) / sent              -> "did it reach interview stage?"
 *  - offerRate      = Offer / sent
 */
export function summarize(byStatus) {
  const count = (s) => byStatus[s] || 0;
  const total = STATUSES.reduce((sum, s) => sum + count(s), 0);
  const sent = total - count('Wishlist');
  return {
    total,
    sent,
    interviews: count('Interview'),
    offers: count('Offer'),
    rejected: count('Rejected'),
    responseRate: rate(count('Interview') + count('Offer') + count('Rejected'), sent),
    interviewRate: rate(count('Interview') + count('Offer'), sent),
    offerRate: rate(count('Offer'), sent),
  };
}

router.get('/', async (req, res) => {
  const userId = req.userId;

  const [statusRows, weekRow, upcoming, followUps, activity, userRow] = await Promise.all([
    query(
      'SELECT status, COUNT(*)::int AS count FROM applications WHERE user_id = $1 GROUP BY status',
      [userId],
    ),
    query(
      `SELECT COUNT(*)::int AS count FROM applications
        WHERE user_id = $1 AND status <> 'Wishlist'
          AND applied_date >= date_trunc('week', CURRENT_DATE)::date`,
      [userId],
    ),
    query(
      `SELECT id, company_name, job_title, status, next_interview_date
         FROM applications
        WHERE user_id = $1 AND next_interview_date >= now() AND status <> 'Rejected'
        ORDER BY next_interview_date ASC
        LIMIT 5`,
      [userId],
    ),
    query(
      `SELECT id, company_name, job_title, status, follow_up_date
         FROM applications
        WHERE user_id = $1 AND follow_up_date IS NOT NULL
          AND follow_up_date <= CURRENT_DATE + 3
          AND status IN ('Applied', 'Interview')
        ORDER BY follow_up_date ASC
        LIMIT 5`,
      [userId],
    ),
    query(
      `SELECT e.id, e.from_status, e.to_status, e.created_at,
              a.id AS application_id, a.company_name, a.job_title
         FROM application_events e
         JOIN applications a ON a.id = e.application_id
        WHERE a.user_id = $1
        ORDER BY e.created_at DESC, e.id DESC
        LIMIT 6`,
      [userId],
    ),
    query('SELECT weekly_goal FROM users WHERE id = $1', [userId]),
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const row of statusRows.rows) byStatus[row.status] = row.count;

  const upcomingInterviews = upcoming.rows;

  res.json({
    byStatus,
    summary: { ...summarize(byStatus), upcomingInterviewCount: upcomingInterviews.length },
    weekly: {
      goal: userRow.rows[0]?.weekly_goal ?? 0,
      applied: weekRow.rows[0].count,
    },
    upcomingInterviews,
    followUpsDue: followUps.rows,
    recentActivity: activity.rows,
  });
});

export default router;
