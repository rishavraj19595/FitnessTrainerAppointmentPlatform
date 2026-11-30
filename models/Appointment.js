// FEATURE: APPOINTMENT MANAGEMENT MODEL
// Collection 2/5: 'appointments'
// Unified appointments collection supporting both ONLINE and OFFLINE sessions,
// trainer scheduling, gym location check-ins, attendance records, meeting links,
// cancellations, rescheduling, and atomic session credit status.

import mongoose from "mongoose";

const AppointmentSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      index: true,
    },
    traineeId: {
      type: String,
      required: true,
      index: true,
    },
    traineeName: {
      type: String,
      default: "",
    },
    trainerId: {
      type: String,
      required: true,
      index: true,
    },
    trainerName: {
      type: String,
      default: "",
    },
    trainingMode: {
      type: String,
      enum: ["ONLINE", "OFFLINE"],
      default: "ONLINE",
      index: true,
    },

    // Offline Gym Specifics
    gymLocationId: {
      type: String,
      default: null,
      index: true,
    },
    gymName: {
      type: String,
      default: "",
    },
    gymAddress: {
      type: String,
      default: "",
    },

    // Timing
    scheduledDate: {
      type: String, // YYYY-MM-DD
      required: true,
      index: true,
    },
    startTime: {
      type: String, // HH:mm (e.g. 09:00)
      required: true,
    },
    endTime: {
      type: String, // HH:mm (e.g. 10:00)
      required: true,
    },

    // Multi-Day Session Tracking (e.g. 15-day coaching program per booking)
    totalDays: {
      type: Number,
      default: 15,
    },
    completedDays: {
      type: Number,
      default: 0,
    },
    remainingDays: {
      type: Number,
      default: 15,
    },
    dayLogs: [
      {
        dayNumber: Number,
        completedAt: { type: Date, default: Date.now },
        markedBy: String,
        notes: String,
      },
    ],

    // Status Lifecycle
    status: {
      type: String,
      enum: [
        "PENDING",
        "CONFIRMED",
        "CANCELLED",
        "COMPLETED",
        "REJECTED",
        "RESCHEDULED",
        "NO_SHOW",
      ],
      default: "CONFIRMED",
      index: true,
    },

    // Online Meeting Link (Google Meet / Zoom)
    meetingLink: {
      type: String,
      default: "",
    },

    // Session Package Link & Credit Lifecycle
    packageId: {
      type: String,
      default: null,
      index: true,
    },
    sessionCreditStatus: {
      type: String,
      enum: ["NONE", "RESERVED", "DEDUCTED", "RELEASED"],
      default: "NONE",
      index: true,
    },

    // Payment Reference
    paymentId: {
      type: String,
      default: null,
    },
    paymentStatus: {
      type: String,
      enum: ["PAID", "UNPAID", "REFUNDED"],
      default: "PAID",
    },
    amount: {
      type: Number,
      default: 0,
    },

    // Cancellation Details
    cancellationDetails: {
      reason: { type: String, default: "" },
      cancelledBy: { type: String, default: "" }, // 'trainee' | 'trainer' | 'admin'
      cancelledAt: { type: Date, default: null },
      creditReleased: { type: Boolean, default: false },
      refundProcessed: { type: Boolean, default: false },
    },

    // Rescheduling History
    reschedulingHistory: [
      {
        previousDate: String,
        previousStartTime: String,
        previousEndTime: String,
        rescheduledAt: { type: Date, default: Date.now },
        reason: String,
        rescheduledBy: String,
      },
    ],

    // Physical or Digital Attendance Tracking
    attendanceRecord: {
      status: {
        type: String,
        enum: ["PRESENT", "ABSENT", "NO_SHOW", "PENDING"],
        default: "PENDING",
      },
      markedBy: { type: String, default: null },
      markedAt: { type: Date, default: null },
      notes: { type: String, default: "" },
    },

    // Check-in (Physical Gym / QR / Online entry)
    checkIn: {
      checkedIn: { type: Boolean, default: false },
      checkInTime: { type: Date, default: null },
      checkInMethod: {
        type: String,
        enum: ["QR", "MANUAL", "ONLINE"],
        default: "MANUAL",
      },
    },

    notes: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: true,
    strict: false,
  }
);

// Compound indexes for conflict prevention & rapid dashboard queries
AppointmentSchema.index(
  { trainerId: 1, scheduledDate: 1, startTime: 1 },
  { background: true }
);
AppointmentSchema.index(
  { traineeId: 1, scheduledDate: 1, status: 1 },
  { background: true }
);
AppointmentSchema.index(
  { gymLocationId: 1, scheduledDate: 1, startTime: 1 },
  { background: true }
);

export default mongoose.models.Appointment ||
  mongoose.model("Appointment", AppointmentSchema, "appointments");
