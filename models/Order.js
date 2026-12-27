import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema(
  {
    menuItem: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MenuItem",
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    price: {
      type: Number,
      required: true,
      min: 0,
    },

    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be a whole number",
      },
    },
  },
  {
    _id: false,
  },
);

// Reasons a customer can pick when cancelling; "other" needs a note
export const CANCEL_REASONS = [
  "changed_mind",
  "ordered_by_mistake",
  "wrong_items",
  "delivery_too_slow",
  "other",
];

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    customerName: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
    },

    customerPhone: {
      type: String,
      required: [true, "Customer phone is required"],
      trim: true,
    },

    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },

    items: {
      type: [orderItemSchema],
      validate: {
        validator: (items) => items.length > 0,
        message: "An order needs at least one item",
      },
    },

    total: {
      type: Number,
      required: true,
      min: 0,
    },

    status: {
      type: String,
      enum: ["pending", "preparing", "delivered", "cancelled"],
      default: "pending",
      index: true,
    },

    driver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Driver",
    },
    orderType: {
      type: String,
      enum: ["delivery", "pickup"],
      default: "delivery",
    },
    deliveryAddress: {
      type: String,
      trim: true,
      required: [
        function () {
          return this.isNew && this.orderType === "delivery";
        },
        "Delivery address is required",
      ],
    },

    cancelReason: {
      type: String,
      enum: CANCEL_REASONS,
    },
    cancelNote: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },

    // Customer removed it from their own list; the restaurant keeps the record
    hiddenByCustomer: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  },
);

orderSchema.pre("validate", function () {
  if (Array.isArray(this.items)) {
    const sum = this.items.reduce(
      (acc, item) => acc + item.price * item.quantity,
      0,
    );
    this.total = Math.round(sum * 100) / 100;
  }
});

const Order = mongoose.model("Order", orderSchema);

export default Order;
