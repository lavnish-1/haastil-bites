// An error with an HTTP status, e.g. throw new HttpError(404, 'Item not found').
// The error handler turns it into a JSON response.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
