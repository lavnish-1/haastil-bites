import mongoose from 'mongoose';

export const HOSTELS = ['GH-1', 'GH-11', 'GH-12'];
export const ORDER_STATUSES = ['placed', 'preparing', 'delivered', 'cancelled'];

// The name and price are copied from the menu at order time, so an order keeps
// showing what the student actually paid even if the menu changes later.
const orderLineSchema = new mongoose.Schema(
  {
    menuItem: { type: mongoose.Schema.Types.ObjectId, ref: 'MenuItem', required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 1 }, // whole rupees
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    items: { type: [orderLineSchema], required: true },
    total: { type: Number, required: true, min: 1 }, // whole rupees, calculated by the server
    hostel: { type: String, enum: HOSTELS, required: true },
    room: { type: String, required: true, trim: true },
    status: { type: String, enum: ORDER_STATUSES, default: 'placed' },
  },
  { timestamps: true },
);

orderSchema.index({ user: 1, createdAt: -1 });

export default mongoose.model('Order', orderSchema);
