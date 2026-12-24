import jwt from 'jsonwebtoken';

export function createToken(userId) {
  // Store only the user id. A token can be read by anyone who has it.
  return jwt.sign({ sub: userId.toString() }, process.env.JWT_SECRET, { expiresIn: '1d' });
}

export function readToken(token) {
  // Throws if the token was changed, signed with another key, or has expired.
  return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
}
