import request from 'supertest';
import { createApp } from '../src/app.js';

export const app = createApp();

let counter = 0;

/** Registers a fresh user and returns a supertest "agent" that keeps the
 *  login cookie between requests, just like a browser would. */
export async function registerUser(overrides = {}) {
  counter += 1;
  const agent = request.agent(app);
  const body = {
    full_name: 'Test User',
    email: `user${counter}@example.com`,
    password: 'password123',
    ...overrides,
  };
  const res = await agent.post('/api/auth/register').send(body);
  if (res.status !== 201) throw new Error(`Register failed: ${JSON.stringify(res.body)}`);
  return { agent, user: res.body.user, password: body.password };
}
