// Loads environment variables once and exposes them as a typed config object.
// Every other file imports from here instead of reading process.env directly,
// so all settings live in one place.
import 'dotenv/config';

const isTest = process.env.NODE_ENV === 'test';
const isProduction = process.env.NODE_ENV === 'production';

const config = {
  port: Number(process.env.PORT) || 4000,
  isProduction,
  isTest,
  databaseUrl: isTest
    ? process.env.TEST_DATABASE_URL ||
      'postgres://jobtracker:jobtracker@localhost:5432/jobtracker_test'
    : process.env.DATABASE_URL ||
      'postgres://jobtracker:jobtracker@localhost:5432/jobtracker',
  databaseSsl: process.env.DATABASE_SSL === 'true',
  jwtSecret: process.env.JWT_SECRET || (isProduction ? '' : 'dev-only-secret-do-not-use-in-production'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
};

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET must be set in production.');
}

export default config;
