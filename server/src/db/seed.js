// Fills the database with a demo account and sample applications, so you can
// see the dashboard and board with real-looking data straight away.
// Usage: npm run db:seed
//   Demo login ->  email: demo@jobtracker.dev   password: password123
import bcrypt from 'bcryptjs';
import pool from './pool.js';
import { migrate } from './migrate.js';

const DEMO_EMAIL = 'demo@jobtracker.dev';
const DEMO_PASSWORD = 'password123';

/** Date string N days from today (negative = in the past). */
function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Timestamp N days from now at a given hour. */
function dateTimeFromNow(n, hour) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
}

// Company names are fictional examples except where a real domain helps show
// the logo feature; nothing here represents a real application.
const SAMPLE = [
  { company_name: 'Spotify', job_title: 'Frontend Engineering Intern', status: 'Interview', priority: 'High', job_url: 'https://www.lifeatspotify.com/jobs', location: 'Stockholm', work_mode: 'Hybrid', salary_range: '€2,500/month', applied_date: daysFromNow(-12), next_interview_date: dateTimeFromNow(3, 14), contact_name: 'Recruiting team', notes: 'Technical interview: React + one algorithm question.' },
  { company_name: 'Google', job_title: 'Software Engineering Intern, Summer', status: 'Applied', priority: 'High', job_url: 'https://www.google.com/about/careers', location: 'Warsaw', work_mode: 'On-site', applied_date: daysFromNow(-3), follow_up_date: daysFromNow(2) },
  { company_name: 'Trendyol', job_title: 'Junior Backend Developer', status: 'Applied', priority: 'Medium', job_url: 'https://www.trendyol.com', location: 'Istanbul', work_mode: 'Hybrid', applied_date: daysFromNow(-1) },
  { company_name: 'Getir', job_title: 'Data Analyst Intern', status: 'Rejected', priority: 'Medium', job_url: 'https://getir.com', location: 'Istanbul', work_mode: 'On-site', applied_date: daysFromNow(-25), notes: 'Rejected after the online assessment. Practice SQL window functions.' },
  { company_name: 'Shopify', job_title: 'Developer Intern', status: 'Offer', priority: 'High', job_url: 'https://www.shopify.com/careers', location: 'Remote', work_mode: 'Remote', salary_range: '$4,000/month', applied_date: daysFromNow(-30), notes: 'Offer received! Reply before the deadline.' },
  { company_name: 'Notion', job_title: 'Product Design Intern', status: 'Wishlist', priority: 'Low', job_url: 'https://www.notion.so/careers', location: 'San Francisco', work_mode: 'On-site' },
  { company_name: 'Microsoft', job_title: 'Explore Program Intern', status: 'Interview', priority: 'Medium', job_url: 'https://careers.microsoft.com', location: 'Dublin', work_mode: 'Hybrid', applied_date: daysFromNow(-9), next_interview_date: dateTimeFromNow(6, 10) },
  { company_name: 'Peak Games', job_title: 'Game Developer Intern', status: 'Applied', priority: 'Low', job_url: 'https://peak.com', location: 'Istanbul', work_mode: 'On-site', applied_date: daysFromNow(-6), follow_up_date: daysFromNow(-1) },
];

async function seed() {
  await migrate();

  await pool.query('DELETE FROM users WHERE email = $1', [DEMO_EMAIL]);
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (full_name, email, password_hash, weekly_goal)
     VALUES ('Demo Student', $1, $2, 5) RETURNING id`,
    [DEMO_EMAIL, hash],
  );
  const userId = rows[0].id;

  const checklist = JSON.stringify([
    { label: 'Research the company', done: true },
    { label: 'Tailor resume / CV', done: true },
    { label: 'Write cover letter', done: false },
    { label: 'Send follow-up email', done: false },
  ]);

  for (const sample of SAMPLE) {
    const app = { ...sample, checklist };
    const fields = Object.keys(app);
    const placeholders = fields.map((_, i) => `$${i + 2}`);
    const inserted = await pool.query(
      `INSERT INTO applications (user_id, ${fields.join(', ')})
       VALUES ($1, ${placeholders.join(', ')}) RETURNING id, status`,
      [userId, ...Object.values(app)],
    );
    const { id, status } = inserted.rows[0];
    await pool.query(
      'INSERT INTO application_events (application_id, from_status, to_status) VALUES ($1, NULL, $2)',
      [id, status],
    );
  }

  console.log(`✅ Seeded ${SAMPLE.length} applications.`);
  console.log(`   Log in with ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

seed()
  .then(() => pool.end())
  .catch((err) => {
    console.error('❌ Seeding failed:', err.message);
    process.exit(1);
  });
