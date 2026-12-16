import { describe, it, expect } from 'vitest';
import { registerUser } from './helpers.js';
import { summarize } from '../src/routes/stats.js';

const job = (overrides = {}) => ({
  company_name: 'Acme',
  job_title: 'Intern',
  ...overrides,
});

describe('Applications CRUD', () => {
  it('creates an application with sensible defaults', async () => {
    const { agent } = await registerUser();
    const res = await agent.post('/api/applications').send(job({ job_url: '' }));

    expect(res.status).toBe(201);
    expect(res.body.application).toMatchObject({
      company_name: 'Acme',
      status: 'Applied',
      priority: 'Medium',
      job_url: null, // empty string stored as NULL
    });
    expect(res.body.application.applied_date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(res.body.application.checklist.length).toBeGreaterThan(0);
  });

  it('validates fields', async () => {
    const { agent } = await registerUser();
    const res = await agent
      .post('/api/applications')
      .send({ company_name: '', job_title: 'Dev', status: 'Hired', job_url: 'ftp://x' });
    expect(res.status).toBe(400);
    expect(res.body.details).toHaveProperty('company_name');
    expect(res.body.details).toHaveProperty('status');
    expect(res.body.details).toHaveProperty('job_url');
  });

  it('reads, updates and deletes an application', async () => {
    const { agent } = await registerUser();
    const { body } = await agent.post('/api/applications').send(job());
    const id = body.application.id;

    const read = await agent.get(`/api/applications/${id}`);
    expect(read.status).toBe(200);
    expect(read.body.events).toHaveLength(1);

    const updated = await agent
      .patch(`/api/applications/${id}`)
      .send({ notes: 'Called the recruiter', checklist: [{ label: 'Prep', done: true }] });
    expect(updated.body.application.notes).toBe('Called the recruiter');
    expect(updated.body.application.checklist).toEqual([{ label: 'Prep', done: true }]);

    await agent.delete(`/api/applications/${id}`).expect(204);
    await agent.get(`/api/applications/${id}`).expect(404);
  });

  it('records every status change in the timeline', async () => {
    const { agent } = await registerUser();
    const { body } = await agent.post('/api/applications').send(job({ status: 'Wishlist' }));
    const id = body.application.id;
    expect(body.application.applied_date).toBeNull();

    const moved = await agent.patch(`/api/applications/${id}`).send({ status: 'Applied' });
    // Leaving the wishlist fills in today's date automatically
    expect(moved.body.application.applied_date).not.toBeNull();

    await agent.patch(`/api/applications/${id}`).send({ status: 'Interview' });

    const { body: detail } = await agent.get(`/api/applications/${id}`);
    expect(detail.events.map((e) => e.to_status)).toEqual(['Wishlist', 'Applied', 'Interview']);
    expect(detail.events[2].from_status).toBe('Applied');
  });

  it("never shows or changes another user's applications", async () => {
    const alice = await registerUser();
    const bob = await registerUser();
    const { body } = await alice.agent.post('/api/applications').send(job());
    const id = body.application.id;

    await bob.agent.get(`/api/applications/${id}`).expect(404);
    await bob.agent.patch(`/api/applications/${id}`).send({ status: 'Offer' }).expect(404);
    await bob.agent.delete(`/api/applications/${id}`).expect(404);
    const list = await bob.agent.get('/api/applications');
    expect(list.body.applications).toHaveLength(0);
  });

  it('searches, filters and sorts', async () => {
    const { agent } = await registerUser();
    await agent.post('/api/applications').send(job({ company_name: 'Zeta', status: 'Offer', priority: 'High' }));
    await agent.post('/api/applications').send(job({ company_name: 'Alpha', job_title: 'Data Analyst' }));
    await agent.post('/api/applications').send(job({ company_name: 'Beta', status: 'Rejected' }));

    const search = await agent.get('/api/applications?search=analyst');
    expect(search.body.applications.map((a) => a.company_name)).toEqual(['Alpha']);

    const filtered = await agent.get('/api/applications?status=Offer,Rejected');
    expect(filtered.body.applications).toHaveLength(2);

    const high = await agent.get('/api/applications?priority=High');
    expect(high.body.applications.map((a) => a.company_name)).toEqual(['Zeta']);

    const sorted = await agent.get('/api/applications?sort=company_name&order=asc');
    expect(sorted.body.applications.map((a) => a.company_name)).toEqual(['Alpha', 'Beta', 'Zeta']);

    // An unknown sort column falls back safely instead of reaching the SQL
    await agent.get('/api/applications?sort=id;DROP TABLE users').expect(200);
  });

  it('returns 404 for a non-numeric id', async () => {
    const { agent } = await registerUser();
    await agent.get('/api/applications/abc').expect(404);
  });
});

describe('Dashboard statistics', () => {
  it('calculates rates from status counts', () => {
    const s = summarize({ Wishlist: 2, Applied: 4, Interview: 2, Offer: 1, Rejected: 3 });
    expect(s.total).toBe(12);
    expect(s.sent).toBe(10);
    expect(s.responseRate).toBe(60); // (2 + 1 + 3) / 10
    expect(s.interviewRate).toBe(30); // (2 + 1) / 10
    expect(s.offerRate).toBe(10);
  });

  it('returns 0% instead of dividing by zero', () => {
    expect(summarize({}).responseRate).toBe(0);
  });

  it('serves live stats that update after changes', async () => {
    const { agent } = await registerUser();
    const nextWeek = new Date(Date.now() + 7 * 86400000).toISOString();
    const { body } = await agent
      .post('/api/applications')
      .send(job({ status: 'Interview', next_interview_date: nextWeek }));
    await agent.post('/api/applications').send(job());

    let stats = (await agent.get('/api/stats')).body;
    expect(stats.byStatus.Interview).toBe(1);
    expect(stats.summary.sent).toBe(2);
    expect(stats.upcomingInterviews).toHaveLength(1);
    expect(stats.weekly.applied).toBe(2);

    await agent.patch(`/api/applications/${body.application.id}`).send({ status: 'Offer' });
    stats = (await agent.get('/api/stats')).body;
    expect(stats.byStatus.Offer).toBe(1);
    expect(stats.summary.offers).toBe(1);
    expect(stats.recentActivity[0].to_status).toBe('Offer');
  });
});
