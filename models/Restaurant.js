// TODO: write the schema and model for Restaurant.
// See Part 2 (Data models) on the assignment page.

import mongoose from "mongoose";
import requireAdmin from '../middleware/requireAdmin.js';
const restaurantSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },

    category: {
      type: String,
      enum: [
        "khmer",
        "chinese",
        "fast-food",
        "drinks",
        "turkish",
        "vietnamese",
        "other",
      ],
      required: true,
    },

    address: {
      type: String,
      required: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    rating: { type: Number, default: 0, min: 0, max: 5 },

    isOpen: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  },
);

const Restaurant = mongoose.model("Restaurant", restaurantSchema);

export default Restaurant;
