// Everything related to login tokens (JWT) and the cookie that carries them.
import jwt from 'jsonwebtoken';
import config from '../config.js';
import { HttpError } from '../utils/httpError.js';

export const COOKIE_NAME = 'token';

const cookieOptions = {
  httpOnly: true, // JavaScript in the browser cannot read it -> protects against XSS token theft
  sameSite: 'lax', // not sent on cross-site POSTs -> basic CSRF protection
  secure: config.isProduction, // only sent over HTTPS in production
  path: '/',
};

/** Create a signed token for a user and store it in an HTTP-only cookie. */
export function setAuthCookie(res, userId) {
  const token = jwt.sign({ sub: String(userId) }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: 7 * 24 * 60 * 60 * 1000 });
}

export function clearAuthCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}

/** Route guard: only lets the request through if it carries a valid token.
 *  Sets req.userId so routes know whose data to read. */
export function requireAuth(req, _res, next) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return next(new HttpError(401, 'Please log in to continue'));

  try {
    const payload = jwt.verify(token, config.jwtSecret);
    req.userId = Number(payload.sub);
    next();
  } catch {
    next(new HttpError(401, 'Your session has expired, please log in again'));
  }
}
