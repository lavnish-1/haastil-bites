import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { HttpError } from '../utils/HttpError.js';
import { createToken } from '../utils/token.js';

const SALT_ROUNDS = 10;
const DUPLICATE_KEY = 11000; // MongoDB's error code when a unique index is broken

// Choose the fields we send, so the password hash can never leak by accident.
function toPublicUser(user) {
  return { id: user._id, name: user.name, email: user.email, role: user.role };
}

export async function signup(req, res) {
  const { name, email, password } = req.body;
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (err) {
    if (err.code === DUPLICATE_KEY) {
      throw new HttpError(409, 'This email is already registered');
    }
    throw err;
  }

  res.status(201).json({ token: createToken(user._id), user: toPublicUser(user) });
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');

  // Same message for both cases, so the login form does not reveal which part was wrong.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw new HttpError(401, 'Wrong email or password');
  }

  res.json({ token: createToken(user._id), user: toPublicUser(user) });
}

export function me(req, res) {
  res.json({ user: toPublicUser(req.user) });
}
