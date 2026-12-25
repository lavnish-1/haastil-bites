import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import Order from '../src/models/Order.js';
import User from '../src/models/User.js';
import { createToken } from '../src/utils/token.js';

const TEST_DB = 'haastil-bites-test'; // never the real database

let server;
let baseUrl;

export async function startTestServer() {
  await connectDB(process.env.MONGO_URI, { dbName: TEST_DB });
  await mongoose.connection.dropDatabase();
  await User.syncIndexes(); // dropping the database also removed the unique email index
  await Order.syncIndexes(); // ...and the order indexes

  await new Promise((resolve) => {
    server = app.listen(0, resolve); // 0 means any free port
  });
  baseUrl = `http://localhost:${server.address().port}`;
}

export async function stopTestServer() {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await mongoose.disconnect();
}

// Saves a user directly and returns a login token for them.
// Pass a different label to create more than one user with the same role.
export async function createUserToken(role, label = role) {
  const user = await User.create({
    name: `Test ${label}`,
    email: `${label}@example.com`,
    passwordHash: 'not-used-in-these-tests',
    role,
  });
  return createToken(user._id);
}

export async function request(method, path, { body, token } = {}) {
  const res = await fetch(baseUrl + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}
