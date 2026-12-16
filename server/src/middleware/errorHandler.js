import config from '../config.js';

/** 404 for any /api route that does not exist. */
export function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

/** Last middleware in the chain: turns any thrown error into a JSON response.
 *  Express 5 forwards errors from async route handlers here automatically. */
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  // Malformed JSON body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }

  const status = err.status || 500;
  if (status >= 500 && !config.isTest) console.error(err);

  res.status(status).json({
    error: status >= 500 ? 'Something went wrong on the server' : err.message,
    ...(err.details ? { details: err.details } : {}),
  });
}
