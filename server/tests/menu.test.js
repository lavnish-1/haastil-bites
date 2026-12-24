import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createUserToken, request, startTestServer, stopTestServer } from './helpers.js';

const maggi = { name: 'Plain Maggi', category: 'maggi', price: 30, stock: 10 };

let admin;
let student;
let itemId;

before(async () => {
  await startTestServer();
  admin = await createUserToken('admin');
  student = await createUserToken('student');
});
after(stopTestServer);

test('only an admin can add a menu item', async () => {
  const visitor = await request('POST', '/api/menu', { body: maggi });
  const asStudent = await request('POST', '/api/menu', { body: maggi, token: student });
  const asAdmin = await request('POST', '/api/menu', { body: maggi, token: admin });

  assert.equal(visitor.status, 401);
  assert.equal(asStudent.status, 403);
  assert.equal(asAdmin.status, 201);
  itemId = asAdmin.body.item._id;
});

test('a bad price, stock or category is rejected', async () => {
  const res = await request('POST', '/api/menu', {
    body: { name: 'Bad item', category: 'pizza', price: 0, stock: -1 },
    token: admin,
  });

  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(res.body.errors).sort(), ['category', 'price', 'stock']);
});

test('anyone can see the menu without logging in', async () => {
  const res = await request('GET', '/api/menu');

  assert.equal(res.status, 200);
  assert.equal(res.body.items.length, 1);
});

test('two restocks at the same time are both counted', async () => {
  const restock = () =>
    request('POST', `/api/menu/${itemId}/restock`, { body: { quantity: 5 }, token: admin });
  await Promise.all([restock(), restock()]);

  const res = await request('GET', '/api/menu');
  assert.equal(res.body.items[0].stock, 20);
});

test('editing an item cannot change its stock', async () => {
  const res = await request('PATCH', `/api/menu/${itemId}`, {
    body: { price: 35, stock: 999 },
    token: admin,
  });

  assert.equal(res.status, 200);
  assert.equal(res.body.item.price, 35);
  assert.equal(res.body.item.stock, 20);
});

test('a hidden item disappears for students but not for the admin', async () => {
  await request('PATCH', `/api/menu/${itemId}`, { body: { isAvailable: false }, token: admin });

  const menu = await request('GET', '/api/menu');
  const all = await request('GET', '/api/menu/all', { token: admin });
  assert.equal(menu.body.items.length, 0);
  assert.equal(all.body.items.length, 1);
});

test('an invalid id gives 400 and an unknown id gives 404', async () => {
  const options = { body: { price: 40 }, token: admin };
  const invalid = await request('PATCH', '/api/menu/abc', options);
  const unknown = await request('PATCH', `/api/menu/${'0'.repeat(24)}`, options);

  assert.equal(invalid.status, 400);
  assert.equal(unknown.status, 404);
});
