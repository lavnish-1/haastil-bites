import MenuItem from '../models/MenuItem.js';
import { HttpError } from '../utils/HttpError.js';

// What students see. Sold-out items stay visible, with a stock of 0.
export async function listMenu(req, res) {
  const items = await MenuItem.find({ isAvailable: true }).sort({ category: 1, name: 1 });
  res.json({ items });
}

// What the admin sees: hidden items too.
export async function listAllItems(req, res) {
  const items = await MenuItem.find().sort({ category: 1, name: 1 });
  res.json({ items });
}

export async function createItem(req, res) {
  const item = await MenuItem.create(req.body);
  res.status(201).json({ item });
}

export async function updateItem(req, res) {
  await applyUpdate(req, res, { $set: req.body });
}

// $inc adds to whatever the stock is at that moment. Setting an exact number
// instead could wipe out an order placed while the admin was typing.
export async function restockItem(req, res) {
  await applyUpdate(req, res, { $inc: { stock: req.body.quantity } });
}

async function applyUpdate(req, res, change) {
  const item = await MenuItem.findByIdAndUpdate(req.params.id, change, {
    returnDocument: 'after',
    runValidators: true,
  });
  if (!item) {
    throw new HttpError(404, 'Menu item not found');
  }
  res.json({ item });
}
