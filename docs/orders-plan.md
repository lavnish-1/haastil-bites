# Orders feature for the Express API (server/)

## Context

The API has auth and a menu with stock. Students need to place orders for hostel delivery, and admins need to manage them. Follows the existing layout: model → zod validators → controller → routes → `app.js` mount → node:test tests that run against the `haastil-bites-test` DB.

## Approach

**1. Model** `server/src/models/Order.js`
- Exports `HOSTELS = ['GH-1','GH-11','GH-12']`, `ORDER_STATUSES = ['placed','preparing','delivered','cancelled']`.
- Fields: `user` (ref User), `items[] { menuItem (ref), name, price, quantity }` (name/price are snapshots, rule 3), `total` (Number), `hostel` (enum), `room` (trimmed string), `status` (default `placed`). `timestamps: true`. Index on `{ user: 1, createdAt: -1 }`.

**2. Validators** `server/src/validators/orderSchemas.js`
- `createOrderSchema`: `items` array (1–20) of `{ menuItemId: 24-hex string, quantity: int 1–20 }` with a `.refine` rejecting duplicate `menuItemId`s (rule 5, 400 with a message on `items`); `hostel` enum; `room` trimmed 1–10 chars. Zod strips unknown keys, so a client-sent `price`/`total` is ignored (rule 2).
- `updateStatusSchema`: `{ status: enum(preparing, delivered, cancelled) }`.

**3. Controller** `server/src/controllers/orderController.js`
- `placeOrder`: inside `session.withTransaction`:
  1. Load the menu items by id (one query). Any missing → 404 "Menu item not found".
  2. For each line, `MenuItem.updateOne({ _id, isAvailable: true, stock: { $gte: quantity } }, { $inc: { stock: -quantity } }, { session })`. If `modifiedCount === 0` → throw `HttpError(409, "Not enough stock for <name>")`. Throwing aborts the transaction, so nothing is saved (rule 1). Stock is never read-then-written.
  3. Total = sum of `price × quantity` using prices read from the DB; snapshot name/price into the lines; `Order.create([...], { session })`. Return 201 `{ order }`.
- `listMyOrders`: `Order.find({ user: req.user._id }).sort({ createdAt: -1 })`.
- `listOrders` (admin): optional `?status=`; an unknown value → 400; sorted newest first; populates user name/email.
- `updateOrderStatus` (admin), allowed transitions table `{ placed: [preparing, cancelled], preparing: [delivered], delivered: [], cancelled: [] }` (rule 4). In a transaction: load order (404 if missing), reject disallowed transition with 409, then `findOneAndUpdate({ _id, status: current }, { status }, { session })` so two concurrent admin requests can't both apply (loser gets 409). On cancel, `MenuItem.bulkWrite` `$inc: stock: +quantity` for each line, in the same transaction, so stock is returned exactly once.
- Note: `preparing` cannot be cancelled, per the stated rules (only placed → cancelled).

**4. Routes** `server/src/routes/orderRoutes.js`
- `router.use(requireLogin)`; `POST /` (validate) ; `GET /mine`; then `requireAdmin` for `GET /` and `PATCH /:id/status` (validate). `router.param('id', checkId)`. `/mine` is declared before any `/:id` route.
- Mount in `app.js`: `app.use('/api/orders', orderRoutes)`.

**5. Tests** `server/tests/orders.test.js` (same helpers/style as menu.test.js; seed menu items via admin API):
- login required; happy path computes total server-side and ignores a client `price`; name/price snapshot survives a later menu price change.
- insufficient stock → 409 and *no* stock changed for other lines (all-or-nothing); unavailable item → 409.
- two concurrent orders for the last unit: one 201, one 409, stock ends at 0.
- duplicate menu item → 400; bad hostel/room/quantity → 400; unknown item → 404.
- `/mine` returns only own orders, newest first; admin list with and without `?status=`, bad status → 400, student → 403.
- status flow placed→preparing→delivered; invalid jumps (placed→delivered, delivered→cancelled, preparing→cancelled) → 409; cancel restores stock and a second cancel → 409 without double-restoring; invalid/unknown id → 400/404.
- Add `Order.syncIndexes()` if needed in helpers (dropDatabase removes indexes), mirroring the User one.

## Risks

- MongoDB transactions require a replica set. Atlas has one; a standalone local `mongod` will fail with "Transaction numbers are only allowed on a replica set". I have not opened `.env`, so I can't confirm `MONGO_URI` points at Atlas; tests will reveal it.
- Admin cancel of `preparing` orders is deliberately not allowed (per your rules). Payments, notifying users and students cancelling their own orders are out of scope.

## Verification

`cd server && npm test` — all existing auth/menu tests plus the new orders tests pass.
