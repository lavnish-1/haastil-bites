import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { request, startTestServer, stopTestServer } from './helpers.js';

const student = { name: 'Test Student', email: 'student@example.com', password: 'maggi12345' };

before(startTestServer);
after(stopTestServer);

test('signup creates a student and never returns the password', async () => {
  const res = await request('POST', '/api/auth/signup', { body: student });

  assert.equal(res.status, 201);
  assert.ok(res.body.token);
  assert.equal(res.body.user.role, 'student');
  assert.ok(!JSON.stringify(res.body).includes('password'));
});

test('signup rejects an email that is already registered, ignoring capitals', async () => {
  const res = await request('POST', '/api/auth/signup', {
    body: { ...student, email: 'STUDENT@example.com' },
  });

  assert.equal(res.status, 409);
});

test('signup lists every invalid field', async () => {
  const res = await request('POST', '/api/auth/signup', {
    body: { name: 'A', email: 'wrong', password: '123' },
  });

  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(res.body.errors).sort(), ['email', 'name', 'password']);
});

test('nobody can sign up as an admin', async () => {
  const res = await request('POST', '/api/auth/signup', {
    body: { ...student, email: 'sneaky@example.com', role: 'admin' },
  });

  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'student');
});

test('login works, and the token identifies the user', async () => {
  const login = await request('POST', '/api/auth/login', {
    body: { email: student.email, password: student.password },
  });
  assert.equal(login.status, 200);

  const me = await request('GET', '/api/auth/me', { token: login.body.token });
  assert.equal(me.status, 200);
  assert.equal(me.body.user.email, student.email);
});

test('a wrong password and an unknown email get the same answer', async () => {
  const wrongPassword = await request('POST', '/api/auth/login', {
    body: { email: student.email, password: 'wrong-password' },
  });
  const unknownEmail = await request('POST', '/api/auth/login', {
    body: { email: 'nobody@example.com', password: 'wrong-password' },
  });

  assert.equal(wrongPassword.status, 401);
  assert.deepEqual(unknownEmail, wrongPassword);
});

test('login rejects a database query sent in place of an email', async () => {
  const res = await request('POST', '/api/auth/login', {
    body: { email: { $gt: '' }, password: student.password },
  });

  assert.equal(res.status, 400);
});

test('a protected route needs a valid token', async () => {
  const noToken = await request('GET', '/api/auth/me');
  const badToken = await request('GET', '/api/auth/me', { token: 'not-a-real-token' });

  assert.equal(noToken.status, 401);
  assert.equal(badToken.status, 401);
});
