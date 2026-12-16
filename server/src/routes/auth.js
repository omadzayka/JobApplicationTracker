// /api/auth — register, log in, log out, and "who am I?"
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { rateLimit } from 'express-rate-limit';
import { query } from '../db/pool.js';
import config from '../config.js';
import { validate } from '../middleware/validate.js';
import { requireAuth, setAuthCookie, clearAuthCookie } from '../middleware/auth.js';
import { registerSchema, loginSchema } from '../utils/validation.js';
import { HttpError } from '../utils/httpError.js';

const router = Router();

// bcrypt "cost": higher = slower to hash = harder to brute-force. 10-12 is standard.
const SALT_ROUNDS = 10;

// Slow down password guessing: max 20 login/register attempts per 15 minutes per IP.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  skip: () => config.isTest,
  message: { error: 'Too many attempts, please try again in a few minutes' },
});

// Columns that are safe to send to the browser (never the password hash!)
const PUBLIC_USER_COLUMNS = 'id, full_name, email, weekly_goal, created_at';

router.post('/register', authLimiter, validate(registerSchema), async (req, res) => {
  const { full_name, email, password } = req.body;

  const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
  if (existing.rowCount > 0) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const { rows } = await query(
    `INSERT INTO users (full_name, email, password_hash)
     VALUES ($1, $2, $3)
     RETURNING ${PUBLIC_USER_COLUMNS}`,
    [full_name, email, passwordHash],
  );

  setAuthCookie(res, rows[0].id);
  res.status(201).json({ user: rows[0] });
});

router.post('/login', authLimiter, validate(loginSchema), async (req, res) => {
  const { email, password } = req.body;

  const { rows } = await query(
    `SELECT ${PUBLIC_USER_COLUMNS}, password_hash FROM users WHERE email = $1`,
    [email],
  );
  const user = rows[0];

  // Same message whether the email or the password is wrong, so attackers
  // cannot find out which emails are registered.
  const ok = user && (await bcrypt.compare(password, user.password_hash));
  if (!ok) throw new HttpError(401, 'Incorrect email or password');

  delete user.password_hash;
  setAuthCookie(res, user.id);
  res.json({ user });
});

router.post('/logout', (_req, res) => {
  clearAuthCookie(res);
  res.status(204).end();
});

router.get('/me', requireAuth, async (req, res) => {
  const { rows } = await query(`SELECT ${PUBLIC_USER_COLUMNS} FROM users WHERE id = $1`, [
    req.userId,
  ]);
  if (!rows[0]) {
    clearAuthCookie(res);
    throw new HttpError(401, 'Account not found');
  }
  res.json({ user: rows[0] });
});

export { PUBLIC_USER_COLUMNS };
export default router;
