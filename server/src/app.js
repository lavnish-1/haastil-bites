import express from 'express';
import mongoose from 'mongoose';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import menuRoutes from './routes/menuRoutes.js';

const app = express();

app.use(express.json());

// Quick check that the server is up and the database is reachable.
app.get('/api/health', (req, res) => {
  const dbConnected = mongoose.connection.readyState === 1;
  res.status(dbConnected ? 200 : 503).json({
    server: 'ok',
    database: dbConnected ? 'connected' : 'disconnected',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/menu', menuRoutes);

// Order matters: these two must come after all the routes.
app.use(notFound);
app.use(errorHandler);

export default app;
