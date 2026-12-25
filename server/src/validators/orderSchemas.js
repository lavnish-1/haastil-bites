import { z } from 'zod';
import { HOSTELS } from '../models/Order.js';

const orderItem = z.object({
  // Lowercased so the same id in a different letter case counts as a duplicate.
  menuItemId: z
    .string('Menu item id is required')
    .trim()
    .toLowerCase()
    .regex(/^[0-9a-f]{24}$/, 'Invalid menu item id'),
  quantity: z.int('Enter a whole number').min(1, 'Order at least 1').max(20, 'Order 20 or less'),
});

export const createOrderSchema = z.object({
  items: z
    .array(orderItem, 'Items must be a list')
    .min(1, 'Add at least one item')
    .max(20, 'Too many items in one order')
    .refine(
      (items) => new Set(items.map((item) => item.menuItemId)).size === items.length,
      'Each menu item can only be listed once',
    ),
  hostel: z.enum(HOSTELS, `Hostel must be one of: ${HOSTELS.join(', ')}`),
  room: z.string('Room is required').trim().min(1, 'Room is required').max(10, 'Room is too long'),
});

// An order can never go back to "placed", so that is not accepted here.
export const updateStatusSchema = z.object({
  status: z.enum(['preparing', 'delivered', 'cancelled'], 'Status must be preparing, delivered or cancelled'),
});
