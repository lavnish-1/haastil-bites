# Orders feature for the Express API (server/)

Branch: code0/orders-feature

## Context

The API has auth and a menu with stock. Students need to place orders for hostel delivery, and admins need to manage them. Follows the existing layout: model → zod validators → controller → routes → `app.js` mount → node:test tests against the `haastil-bites-test` DB.

## Approach

**1. Model** `server/src/models/Order.js`
- Exports `HOSTELS = ['GH-1','GH-11','GH-12']`, `ORDER_STATUSES = ['placed','preparing','delivered','cancelled']`.
- Fields: `user` (ref User), `items[] { menuItem (ref), name, price, quantity }` (snapshots, rule 3), `total`, `hostel` (enum), `room` (trimmed string), `status` (default `placed`). `timestamps: true`. Index `{ user: 1, createdAt: -1 }`.

**2. Validators** `server/src/validators/orderSchemas.js`
- `createOrderSchema`: `items` array (1–20) of `{ menuItemId, quantity: int 1–20 }`. `menuItemId` is a 24-hex string **transformed to lowercase** (`.toLowerCase()` before the duplicate check), so controllers always see canonical ids. A `.refine` on `items` then rejects duplicates (rule 5, 400) — comparing the lowercased ids, so `ABC…` and `abc…` count as the same item. `hostel` enum; `room` trimmed 1–10 chars. Unknown keys (a client `price`/`total`) are stripped (rule 2).
- `updateStatusSchema`: `{ status: enum(preparing, delivered, cancelled) }`.

**3. Controller** `server/src/controllers/orderController.js`

Transaction rules for every function using one:
- Use `const session = await mongoose.startSession()`, `try { await session.withTransaction(async () => {...}) } finally { await session.endSession() }`.
- **Every query inside the callback gets `{ session }` — including the first lookups** (menu items find, order find, `findOneAndUpdate`, `updateOne`, `bulkWrite`, `create`).
- Queries run **sequentially with `await` in a `for…of` loop; never `Promise.all`** (a session can't run operations in parallel).
- **`withTransaction` may re-run its callback**, so everything derived is built **inside** the callback from scratch on each attempt: the order lines, the snapshot of name/price and the total. Nothing is accumulated in variables declared outside the callback; only the final created order is assigned to an outer `let` at the end of a successful attempt and returned after the transaction.

Functions:
- `placeOrder`, inside the callback:
  1. `MenuItem.find({ _id: { $in: ids } }).session(session)`. Any missing → 404.
  2. For each line in order: `MenuItem.updateOne({ _id, isAvailable: true, stock: { $gte: quantity } }, { $inc: { stock: -quantity } }, { session })`. `modifiedCount === 0` → `HttpError(409, "Not enough stock for <name>")`, aborting everything (rule 1).
  3. Build `lines` and `total` here from DB prices; `Order.create([{...}], { session })`. Return 201 `{ order }`.
- `listMyOrders`: `Order.find({ user: req.user._id }).sort({ createdAt: -1 })` (no transaction).
- `listOrders` (admin): optional `?status=` (unknown → 400), newest first, populate user name/email.
- `updateOrderStatus` (admin), transition table `{ placed: [preparing, cancelled], preparing: [delivered], delivered: [], cancelled: [] }` (rule 4). Inside the transaction: `Order.findById(id).session(session)` (404), reject disallowed transition 409, `Order.findOneAndUpdate({ _id, status: current }, { status }, { session })` (null → 409 for concurrent changes). On cancel, one sequential `MenuItem.updateOne(..., { $inc: { stock: +quantity } }, { session })` per line, same transaction, so stock returns exactly once.
- `preparing` cannot be cancelled, per the rules.

**4. Routes** `server/src/routes/orderRoutes.js`: `router.use(requireLogin)`; `POST /` (validate); `GET /mine`; then `requireAdmin` for `GET /` and `PATCH /:id/status` (validate); `router.param('id', checkId)`. Mount in `app.js` at `/api/orders`.

**5. Tests**
- `server/tests/helpers.js`: in `startTestServer`, **always call `await Order.syncIndexes()`** after dropping the database (next to `User.syncIndexes()`), importing the Order model.
- `server/tests/orders.test.js` (style of menu.test.js; menu items seeded via admin API):
  - login required; happy path total computed server-side, client `price` ignored; name/price snapshot survives a later menu price change.
  - insufficient stock → 409 and no stock changed on other lines; unavailable item → 409.
  - two concurrent orders for the last unit: one 201, one 409, stock 0.
  - duplicate menu item → 400; **same id in different letter case (e.g. lower and upper-case hex) → 400**; bad hostel/room/quantity → 400; unknown item → 404.
  - `/mine` only own orders, newest first; admin list with/without `?status=`; bad status → 400; student → 403.
  - status flow; invalid jumps (placed→delivered, delivered→cancelled, preparing→cancelled) → 409; cancel restores stock; second cancel → 409 without double-restoring; invalid/unknown id → 400/404.

## Risks

- Transactions need a replica set (Atlas is one; a standalone local `mongod` is not). `.env` was not opened; the test run will show it.
- Out of scope: payments, notifications, student self-cancel.

## Verification

`cd server && npm test` — existing auth/menu tests plus new orders tests pass.
