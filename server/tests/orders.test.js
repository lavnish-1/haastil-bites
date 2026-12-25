import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { createUserToken, request, startTestServer, stopTestServer } from './helpers.js';

let admin;
let student;
let other;
let maggi; // price 30, stock 10
let chips; // price 20, stock 1

async function addItem(body) {
  const res = await request('POST', '/api/menu', { body, token: admin });
  return res.body.item;
}

async function stockOf(id) {
  const res = await request('GET', '/api/menu');
  return res.body.items.find((item) => item._id === id).stock;
}

function order(items, token = student, extra = {}) {
  return request('POST', '/api/orders', {
    body: { items, hostel: 'GH-1', room: '204', ...extra },
    token,
  });
}

before(async () => {
  await startTestServer();
  admin = await createUserToken('admin');
  student = await createUserToken('student');
  other = await createUserToken('student', 'student2');
  maggi = await addItem({ name: 'Plain Maggi', category: 'maggi', price: 30, stock: 10 });
  chips = await addItem({ name: 'Chips', category: 'snacks', price: 20, stock: 1 });
});
after(stopTestServer);

test('ordering needs a login', async () => {
  const res = await request('POST', '/api/orders', {
    body: { items: [{ menuItemId: maggi._id, quantity: 1 }], hostel: 'GH-1', room: '1' },
  });
  assert.equal(res.status, 401);
});

test('the server works out the total and ignores a price from the client', async () => {
  const res = await order(
    [{ menuItemId: maggi._id, quantity: 2, price: 1 }],
    student,
    { total: 1 },
  );

  assert.equal(res.status, 201);
  assert.equal(res.body.order.total, 60);
  assert.equal(res.body.order.status, 'placed');
  assert.deepEqual(
    { name: res.body.order.items[0].name, price: res.body.order.items[0].price },
    { name: 'Plain Maggi', price: 30 },
  );
  assert.equal(await stockOf(maggi._id), 8);
});

test('an order keeps the name and price from when it was placed', async () => {
  await request('PATCH', `/api/menu/${maggi._id}`, {
    body: { name: 'Fancy Maggi', price: 99 },
    token: admin,
  });

  const mine = await request('GET', '/api/orders/mine', { token: student });
  assert.equal(mine.body.orders[0].items[0].name, 'Plain Maggi');
  assert.equal(mine.body.orders[0].items[0].price, 30);
  assert.equal(mine.body.orders[0].total, 60);
});

test('not enough stock gives 409 and nothing is saved for any item', async () => {
  const before = await stockOf(maggi._id);
  const res = await order([
    { menuItemId: maggi._id, quantity: 1 },
    { menuItemId: chips._id, quantity: 5 },
  ]);

  assert.equal(res.status, 409);
  assert.equal(await stockOf(maggi._id), before); // the first item was rolled back
  assert.equal(await stockOf(chips._id), 1);
});

test('two orders for the last item at the same time: one wins, one gets 409', async () => {
  const results = await Promise.all([
    order([{ menuItemId: chips._id, quantity: 1 }], student),
    order([{ menuItemId: chips._id, quantity: 1 }], other),
  ]);

  assert.deepEqual(results.map((r) => r.status).sort(), [201, 409]);
  assert.equal(await stockOf(chips._id), 0);
});

test('a hidden item cannot be ordered', async () => {
  const hidden = await addItem({ name: 'Hidden', category: 'drinks', price: 10, stock: 5 });
  await request('PATCH', `/api/menu/${hidden._id}`, { body: { isAvailable: false }, token: admin });

  const res = await order([{ menuItemId: hidden._id, quantity: 1 }]);
  assert.equal(res.status, 409);
});

test('the same item listed twice is rejected, even in a different letter case', async () => {
  const same = await order([
    { menuItemId: maggi._id, quantity: 1 },
    { menuItemId: maggi._id, quantity: 1 },
  ]);
  const mixedCase = await order([
    { menuItemId: maggi._id.toLowerCase(), quantity: 1 },
    { menuItemId: maggi._id.toUpperCase(), quantity: 1 },
  ]);

  assert.equal(same.status, 400);
  assert.ok(same.body.errors.items);
  assert.equal(mixedCase.status, 400);
  assert.ok(mixedCase.body.errors.items);
});

test('a bad hostel, room, quantity or an empty list is rejected', async () => {
  const res = await request('POST', '/api/orders', {
    body: { items: [{ menuItemId: maggi._id, quantity: 0 }], hostel: 'GH-2', room: '' },
    token: student,
  });
  const empty = await order([]);

  assert.equal(res.status, 400);
  assert.deepEqual(Object.keys(res.body.errors).sort(), ['hostel', 'items.0.quantity', 'room']);
  assert.equal(empty.status, 400);
});

test('an unknown menu item gives 404', async () => {
  const res = await order([{ menuItemId: '0'.repeat(24), quantity: 1 }]);
  assert.equal(res.status, 404);
});

test('"mine" shows only my orders, newest first', async () => {
  // A fresh student, so earlier tests (like the chips race) cannot change the count.
  const newcomer = await createUserToken('student', 'student3');
  const first = await order([{ menuItemId: maggi._id, quantity: 1 }], newcomer);
  const second = await order([{ menuItemId: maggi._id, quantity: 1 }], newcomer);
  const mine = await request('GET', '/api/orders/mine', { token: newcomer });

  assert.equal(first.status, 201);
  assert.equal(second.status, 201);
  assert.equal(mine.status, 200);
  assert.deepEqual(
    mine.body.orders.map((o) => o._id),
    [second.body.order._id, first.body.order._id],
  );
});

test('only an admin can list all orders, and can filter by status', async () => {
  const asStudent = await request('GET', '/api/orders', { token: student });
  const all = await request('GET', '/api/orders', { token: admin });
  const delivered = await request('GET', '/api/orders?status=delivered', { token: admin });
  const bad = await request('GET', '/api/orders?status=lost', { token: admin });

  assert.equal(asStudent.status, 403);
  assert.equal(all.body.orders.length, 4); // total test order + chips race winner + 2 from "mine"
  assert.equal(delivered.body.orders.length, 0);
  assert.equal(bad.status, 400);
});

test('an order moves placed -> preparing -> delivered, and no other way', async () => {
  const placed = await order([{ menuItemId: maggi._id, quantity: 1 }]);
  const url = `/api/orders/${placed.body.order._id}/status`;
  const set = (status, token = admin) => request('PATCH', url, { body: { status }, token });

  assert.equal((await set('preparing', student)).status, 403);
  assert.equal((await set('delivered')).status, 409); // cannot skip preparing
  assert.equal((await set('placed')).status, 400);
  assert.equal((await set('preparing')).status, 200);
  assert.equal((await set('cancelled')).status, 409); // too late to cancel
  assert.equal((await set('delivered')).body.order.status, 'delivered');
  assert.equal((await set('cancelled')).status, 409);
});

test('cancelling gives the stock back, and only once', async () => {
  const item = await addItem({ name: 'Tea', category: 'drinks', price: 10, stock: 5 });
  const placed = await order([{ menuItemId: item._id, quantity: 3 }]);
  assert.equal(await stockOf(item._id), 2);

  const url = `/api/orders/${placed.body.order._id}/status`;
  const cancel = () => request('PATCH', url, { body: { status: 'cancelled' }, token: admin });
  const results = await Promise.all([cancel(), cancel()]);

  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal(await stockOf(item._id), 5);
  assert.equal((await cancel()).status, 409);
  assert.equal(await stockOf(item._id), 5);
});

test('an invalid order id gives 400 and an unknown one gives 404', async () => {
  const options = { body: { status: 'preparing' }, token: admin };
  const invalid = await request('PATCH', '/api/orders/abc/status', options);
  const unknown = await request('PATCH', `/api/orders/${'0'.repeat(24)}/status`, options);

  assert.equal(invalid.status, 400);
  assert.equal(unknown.status, 404);
});
