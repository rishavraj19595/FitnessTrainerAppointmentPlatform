// FEATURE: PAYMENT & FINANCIAL LEDGER MODEL
// Collection 4/5: 'payments'
// Stores all financial transactions, verified Razorpay payment receipts,
// session package purchases, membership subscriptions, trainer earnings splits,
// platform fees, and refund tracking.

import mongoose from "mongoose";

const PaymentSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    userName: {
      type: String,
      default: "",
    },
    userEmail: {
      type: String,
      default: "",
    },
    trainerId: {
      type: String,
      default: null,
      index: true,
    },
    trainerName: {
      type: String,
      default: "",
    },
    appointmentId: {
      type: String,
      default: null,
      index: true,
    },
    packageId: {
      type: String,
      default: null,
      index: true,
    },

    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      default: "INR",
    },
    type: {
      type: String,
      enum: ["PACKAGE_PURCHASE", "SESSION_BOOKING", "MEMBERSHIP", "REFUND"],
      default: "SESSION_BOOKING",
      index: true,
    },
    status: {
      type: String,
      enum: ["PENDING", "SUCCESS", "FAILED", "REFUNDED"],
      default: "PENDING",
      index: true,
    },
    paymentMethod: {
      type: String,
      default: "RAZORPAY",
    },

    // Razorpay Specifics
    razorpayOrderId: {
      type: String,
      default: null,
      index: true,
    },
    razorpayPaymentId: {
      type: String,
      default: null,
      index: true,
    },
    razorpaySignature: {
      type: String,
      default: null,
    },
    receiptNumber: {
      type: String,
      default: () => `rcpt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      index: true,
    },

    // Revenue Split (85% Trainer / 15% Platform)
    trainerEarningsAmount: {
      type: Number,
      default: 0,
    },
    platformFeeAmount: {
      type: Number,
      default: 0,
    },

    // Refund Tracking
    refundDetails: {
      refundId: { type: String, default: null },
      amount: { type: Number, default: 0 },
      reason: { type: String, default: "" },
      processedAt: { type: Date, default: null },
    },

    description: {
      type: String,
      default: "",
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    strict: false,
  }
);

PaymentSchema.index({ status: 1, createdAt: -1 });
PaymentSchema.index({ userId: 1, status: 1 });
PaymentSchema.index({ trainerId: 1, status: 1 });

export default mongoose.models.Payment ||
  mongoose.model("Payment", PaymentSchema, "payments");
