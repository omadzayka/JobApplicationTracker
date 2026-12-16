import { describe, it, expect } from 'vitest';
import request from 'supertest';
import { app, registerUser } from './helpers.js';

describe('Authentication', () => {
  it('registers a user, sets an HTTP-only cookie and never returns the password hash', async () => {
    const res = await request(app).post('/api/auth/register').send({
      full_name: 'Ada Lovelace',
      email: 'ADA@Example.com',
      password: 'supersecret',
    });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('ada@example.com'); // stored lowercase
    expect(res.body.user).not.toHaveProperty('password_hash');
    const cookie = res.headers['set-cookie'][0];
    expect(cookie).toMatch(/token=/);
    expect(cookie).toMatch(/HttpOnly/);
  });

  it('rejects a duplicate email', async () => {
    await registerUser({ email: 'dup@example.com' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ full_name: 'Someone', email: 'dup@example.com', password: 'password123' });
    expect(res.status).toBe(409);
  });

  it('validates the registration form', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ full_name: 'A', email: 'not-an-email', password: 'short' });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.details).sort()).toEqual(['email', 'full_name', 'password']);
  });

  it('logs in with the right password and refuses the wrong one', async () => {
    await registerUser({ email: 'login@example.com', password: 'rightpassword' });

    const bad = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@example.com', password: 'wrongpassword' });
    expect(bad.status).toBe(401);

    const good = await request(app)
      .post('/api/auth/login')
      .send({ email: 'login@example.com', password: 'rightpassword' });
    expect(good.status).toBe(200);
    expect(good.body.user.email).toBe('login@example.com');
  });

  it('returns the current user from /me and forgets them after logout', async () => {
    const { agent, user } = await registerUser();

    const me = await agent.get('/api/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.id).toBe(user.id);

    await agent.post('/api/auth/logout').expect(204);
    await agent.get('/api/auth/me').expect(401);
  });

  it('blocks protected routes without a login', async () => {
    await request(app).get('/api/applications').expect(401);
    await request(app).get('/api/stats').expect(401);
  });

  it('rejects a forged token', async () => {
    await request(app)
      .get('/api/auth/me')
      .set('Cookie', 'token=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.forged')
      .expect(401);
  });
});

describe('Profile', () => {
  it('updates name and weekly goal', async () => {
    const { agent } = await registerUser();
    const res = await agent.patch('/api/users/me').send({ full_name: 'New Name', weekly_goal: 12 });
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ full_name: 'New Name', weekly_goal: 12 });
  });

  it('changes the password only when the current one is correct', async () => {
    const { agent, user } = await registerUser({ password: 'oldpassword' });

    await agent
      .put('/api/users/me/password')
      .send({ current_password: 'nope', new_password: 'newpassword' })
      .expect(400);

    await agent
      .put('/api/users/me/password')
      .send({ current_password: 'oldpassword', new_password: 'newpassword' })
      .expect(204);

    await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'newpassword' })
      .expect(200);
  });

  it('deletes the account and its data', async () => {
    const { agent } = await registerUser({ password: 'password123' });
    await agent.post('/api/applications').send({ company_name: 'X', job_title: 'Y' }).expect(201);

    await agent.delete('/api/users/me').send({ password: 'password123' }).expect(204);
    await agent.get('/api/applications').expect(401);
  });
});
