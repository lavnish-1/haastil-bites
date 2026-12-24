import { z } from 'zod';
import { CATEGORIES } from '../models/MenuItem.js';

const details = {
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(60, 'Name is too long'),
  description: z.string().trim().max(200, 'Description is too long').optional(),
  category: z.enum(CATEGORIES, `Category must be one of: ${CATEGORIES.join(', ')}`),
  price: z
    .int('Price must be a whole number')
    .min(1, 'Price must be at least ₹1')
    .max(5000, 'Price is too high'),
  isAvailable: z.boolean('isAvailable must be true or false').optional(),
};

const quantity = z.int('Enter a whole number').max(1000, 'Enter 1000 or less');

export const createItemSchema = z.object({
  ...details,
  stock: quantity.min(0, 'Stock cannot be negative'),
});

// Stock is left out on purpose. It can only be changed through restock.
export const updateItemSchema = z
  .object(details)
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Send at least one field to update');

export const restockSchema = z.object({
  quantity: quantity.min(1, 'Add at least 1'),
});
