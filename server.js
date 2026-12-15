
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';

import logger from './middleware/logger.js';
import errorHandler from './middleware/errorHandler.js';

import restaurantRoutes from './routes/restaurantRoutes.js';
import menuItemRoutes from './routes/menuItemRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import driverRoutes from './routes/driverRoutes.js';
import authRouter from './routes/authRoutes.js';
import requireAuth from './middleware/auth.js';

if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET is missing. Add it to your .env file (see .env.example).');
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(logger);

// Test route
app.get('/api/health', (req, res) => {
  res.json({ success: true, data: 'API is running' });
});

// Public: register and log in
app.use('/api/auth', authRouter);

// Everything below this line needs a valid token
app.use('/api', requireAuth);

// API routes
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/menu-items', menuItemRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/drivers', driverRoutes);
app.use('/api', reviewRoutes);

// Route not found
app.use((req, res, next) => {
  const error = new Error('Route not found');
  error.status = 404;
  next(error);
});

// Global error handler (must be last)
app.use(errorHandler);

// Connect to MongoDB, then start the server
try {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('MongoDB connected');

  app.listen(PORT, () => {
    console.log(`Server: http://localhost:${PORT}`);
  });
} catch (error) {
  console.error('MongoDB connection failed:', error.message);
  process.exit(1);
}
