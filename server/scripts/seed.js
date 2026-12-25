// Creates the admin account and a starter menu. Safe to run more than once.
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { connectDB } from '../src/config/db.js';
import MenuItem from '../src/models/MenuItem.js';
import User from '../src/models/User.js';

const starterMenu = [
  { name: 'Plain Maggi', category: 'maggi', price: 20, stock: 20 },
  { name: 'Plain Maggi with Onion', category: 'maggi', price: 25, stock: 20 },
  { name: 'Cheese Maggi', category: 'maggi', price: 35, stock: 20 },
  { name: 'Kurkure + Lays Mix Chaat', category: 'snacks', price: 50, stock: 20 },
  { name: 'Bhelpuri', category: 'snacks', price: 59, stock: 20 },
  { name: 'Coffee', category: 'drinks', price: 20, stock: 20 },
];

// "npm run seed:replace" deletes the current menu and adds the one above.
// Old orders are not affected, because each keeps its own copy of names and prices.
const replaceMenu = process.argv.includes('--replace-menu');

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
  if (replaceMenu) {
    await MenuItem.deleteMany();
    console.log('Old menu removed');
  }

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
