import mongoose from 'mongoose';
import requireAdmin from '../middleware/requireAdmin.js';
const driverSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },

    phone: {
      type: String,
      required: [true, 'Phone is required'],
      trim: true,
    },

    vehicle: {
      type: String,
      enum: ['motorbike',  'car', 'bike'],
      required: true,
    },

    isAvailable: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

const Driver = mongoose.model('Driver', driverSchema);

export default Driver;
