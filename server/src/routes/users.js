// /api/users/me — profile settings (name, weekly goal), password change, account deletion.
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query } from '../db/pool.js';
import { validate } from '../middleware/validate.js';
import { clearAuthCookie } from '../middleware/auth.js';
import { profileSchema, passwordSchema, deleteAccountSchema } from '../utils/validation.js';
import { HttpError } from '../utils/httpError.js';
import { PUBLIC_USER_COLUMNS } from './auth.js';

const router = Router();

router.patch('/me', validate(profileSchema), async (req, res) => {
  const { full_name, weekly_goal } = req.body;
  const { rows } = await query(
    `UPDATE users
        SET full_name   = COALESCE($1, full_name),
            weekly_goal = COALESCE($2, weekly_goal)
      WHERE id = $3
      RETURNING ${PUBLIC_USER_COLUMNS}`,
    [full_name ?? null, weekly_goal ?? null, req.userId],
  );
  if (!rows[0]) throw new HttpError(404, 'Account not found');
  res.json({ user: rows[0] });
});

router.put('/me/password', validate(passwordSchema), async (req, res) => {
  const { current_password, new_password } = req.body;
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.userId]);
  if (!rows[0]) throw new HttpError(404, 'Account not found');

  const ok = await bcrypt.compare(current_password, rows[0].password_hash);
  if (!ok) {
    throw new HttpError(400, 'Validation failed', {
      current_password: 'Current password is incorrect',
    });
  }

  const hash = await bcrypt.hash(new_password, 10);
  await query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.userId]);
  res.status(204).end();
});

router.delete('/me', validate(deleteAccountSchema), async (req, res) => {
  const { rows } = await query('SELECT password_hash FROM users WHERE id = $1', [req.userId]);
  if (!rows[0]) throw new HttpError(404, 'Account not found');

  const ok = await bcrypt.compare(req.body.password, rows[0].password_hash);
  if (!ok) throw new HttpError(400, 'Validation failed', { password: 'Password is incorrect' });

  // ON DELETE CASCADE removes the user's applications and their history too.
  await query('DELETE FROM users WHERE id = $1', [req.userId]);
  clearAuthCookie(res);
  res.status(204).end();
});

export default router;
