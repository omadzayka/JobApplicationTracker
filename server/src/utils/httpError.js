/** An error that carries an HTTP status code, e.g. `throw new HttpError(404, 'Not found')`.
 *  The error handler middleware turns it into a JSON response. */
export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}
