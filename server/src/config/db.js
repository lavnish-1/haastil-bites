import mongoose from 'mongoose';

export async function connectDB(uri, options = {}) {
  if (!uri) {
    throw new Error('MONGO_URI is missing. Add it to server/.env');
  }

  // Give up after 5 seconds instead of the default 30, so a wrong password or
  // a blocked IP address shows up quickly.
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000, ...options });
  console.log(`MongoDB connected: ${mongoose.connection.name}`);
}
