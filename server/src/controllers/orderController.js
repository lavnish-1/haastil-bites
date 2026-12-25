import mongoose from 'mongoose';
import MenuItem from '../models/MenuItem.js';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import { HttpError } from '../utils/HttpError.js';

// Which status an order may move to from each status.
const NEXT_STATUSES = {
  placed: ['preparing', 'cancelled'],
  preparing: ['delivered'],
  delivered: [],
  cancelled: [],
};

// Runs `work` as one all-or-nothing transaction and returns what it returns.
// withTransaction can run the callback again after a temporary database error,
// so everything `work` builds must be built inside it, from scratch.
// Every query inside must get { session }, and must be awaited one at a time.
async function inTransaction(work) {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

export async function placeOrder(req, res) {
  const { items: requested, hostel, room } = req.body;

  const order = await inTransaction(async (session) => {
    const ids = requested.map((line) => line.menuItemId);
    const menuItems = await MenuItem.find({ _id: { $in: ids } }).session(session);
    const byId = new Map(menuItems.map((item) => [item._id.toString(), item]));

    // Built here, inside the callback, so a retry starts with fresh values.
    const lines = [];
    let total = 0;

    for (const { menuItemId, quantity } of requested) {
      const item = byId.get(menuItemId);
      if (!item) {
        throw new HttpError(404, 'Menu item not found');
      }

      // One atomic update: it only matches while enough stock is left, so two
      // orders for the last item can never both succeed.
      const { modifiedCount } = await MenuItem.updateOne(
        { _id: item._id, isAvailable: true, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { session },
      );
      if (modifiedCount === 0) {
        throw new HttpError(409, `Not enough stock for ${item.name}`);
      }

      // The price comes from the database, never from the client.
      lines.push({ menuItem: item._id, name: item.name, price: item.price, quantity });
      total += item.price * quantity;
    }

    const [created] = await Order.create(
      [{ user: req.user._id, items: lines, total, hostel, room }],
      { session },
    );
    return created;
  });

  res.status(201).json({ order });
}

export async function listMyOrders(req, res) {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json({ orders });
}

export async function listOrders(req, res) {
  const { status } = req.query;
  if (status !== undefined && !ORDER_STATUSES.includes(status)) {
    throw new HttpError(400, `Status must be one of: ${ORDER_STATUSES.join(', ')}`);
  }

  const filter = status ? { status } : {};
  const orders = await Order.find(filter)
    .sort({ createdAt: -1 })
    .populate('user', 'name email');
  res.json({ orders });
}

export async function updateOrderStatus(req, res) {
  const { status } = req.body;

  const order = await inTransaction(async (session) => {
    const current = await Order.findById(req.params.id).session(session);
    if (!current) {
      throw new HttpError(404, 'Order not found');
    }
    if (!NEXT_STATUSES[current.status].includes(status)) {
      throw new HttpError(409, `An order that is ${current.status} cannot become ${status}`);
    }

    // Only matches while the status is still what we just read, so two admins
    // acting at once cannot both apply (and cancel cannot return stock twice).
    const updated = await Order.findOneAndUpdate(
      { _id: current._id, status: current.status },
      { status },
      { session, returnDocument: 'after' },
    );
    if (!updated) {
      throw new HttpError(409, 'This order was just changed. Please refresh and try again');
    }

    if (status === 'cancelled') {
      for (const line of updated.items) {
        await MenuItem.updateOne(
          { _id: line.menuItem },
          { $inc: { stock: line.quantity } },
          { session },
        );
      }
    }
    return updated;
  });

  res.json({ order });
}
