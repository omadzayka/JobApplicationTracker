import { HttpError } from '../utils/httpError.js';

/**
 * Middleware factory: checks req.body against a zod schema.
 * On success, req.body is replaced by the cleaned-up data (trimmed strings,
 * empty strings turned into null, unknown fields removed).
 * On failure, responds 400 with one message per field, e.g.
 *   { "error": "Validation failed", "details": { "email": "Enter a valid email address" } }
 */
export function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const details = {};
      for (const issue of result.error.issues) {
        const field = issue.path.join('.') || 'body';
        if (!details[field]) details[field] = issue.message;
      }
      return next(new HttpError(400, 'Validation failed', details));
    }
    req.body = result.data;
    next();
  };
}
