import { HttpError } from '../utils/HttpError.js';

// Without this, an id like "abc" makes Mongoose throw, and the user sees a 500 error.
export function checkId(req, res, next, id) {
  if (!/^[0-9a-f]{24}$/i.test(id)) {
    throw new HttpError(400, 'Invalid id');
  }
  next();
}
