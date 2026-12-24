import mongoose from 'mongoose';

export const CATEGORIES = ['maggi', 'snacks', 'drinks'];

const menuItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true, default: '' },
    category: { type: String, enum: CATEGORIES, required: true },
    price: { type: Number, required: true, min: 1 }, // whole rupees
    stock: { type: Number, required: true, min: 0 },
    // We hide an item instead of deleting it, so it can come back later.
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export default mongoose.model('MenuItem', menuItemSchema);
