// Creates the admin account and a starter menu. Safe to run more than once.
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import MenuItem from '../src/models/MenuItem.js';
import User from '../src/models/User.js';

const starterMenu = [
  { name: 'Plain Maggi', category: 'maggi', price: 30, stock: 20 },
  { name: 'Cheese Maggi', category: 'maggi', price: 50, stock: 15 },
  { name: 'Bread Omelette', category: 'snacks', price: 45, stock: 10 },
  { name: 'Masala Chips', category: 'snacks', price: 20, stock: 25 },
  { name: 'Hot Coffee', category: 'drinks', price: 25, stock: 20 },
];

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password || password.length < 8) {
    throw new Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) in server/.env');
  }

  if (await User.exists({ email })) {
    console.log(`A user with the email ${email} already exists. Nothing changed.`);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await User.create({ name: 'Admin', email, passwordHash, role: 'admin' });
  console.log(`Admin created: ${email}`);
}

async function seedMenu() {
  if ((await MenuItem.countDocuments()) > 0) {
    console.log('The menu already has items. Nothing changed.');
    return;
  }

  await MenuItem.insertMany(starterMenu);
  console.log(`Added ${starterMenu.length} menu items`);
}

try {
  await connectDB(process.env.MONGO_URI);
  await seedAdmin();
  await seedMenu();
} catch (err) {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
