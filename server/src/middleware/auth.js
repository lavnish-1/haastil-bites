import User from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';
import { readToken } from '../utils/token.js';

// Allows only logged-in users and puts the user on req.user.
export async function requireLogin(req, res, next) {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new HttpError(401, 'Please log in');
  }

  let payload;
  try {
    payload = readToken(token);
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again');
  }

  // Load the user every time, so a deleted user or a changed role takes effect at once.
  const user = await User.findById(payload.sub);
  if (!user) {
    throw new HttpError(401, 'Please log in');
  }

  req.user = user;
  next();
}

// Use after requireLogin.
export function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') {
    throw new HttpError(403, 'Only an admin can do this');
  }
  next();
}
