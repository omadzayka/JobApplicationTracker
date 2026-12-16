// Runs before each test file: makes sure the tables exist and are empty.
import { beforeAll, afterAll } from 'vitest';
import pool from '../src/db/pool.js';
import { migrate } from '../src/db/migrate.js';

beforeAll(async () => {
  await migrate();
  await pool.query('TRUNCATE application_events, applications, users RESTART IDENTITY CASCADE');
});

afterAll(async () => {
  await pool.end();
});
