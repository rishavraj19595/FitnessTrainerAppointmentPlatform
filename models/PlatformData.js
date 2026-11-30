// FEATURE: PLATFORM DATA & COMMUNICATION MODEL
// Collection 5/5: 'platform_data'
// Unified platform metadata collection using a 'type' discriminator to store:
// 1. 'NOTIFICATION' - System notifications for all lifecycle events
// 2. 'MESSAGE' - 1-on-1 private messaging between assigned trainer & trainee
// 3. 'TRAINER_ASSIGNMENT' - Historical & active trainer-trainee assignment linkages
// 4. 'GYM_LOCATION' - Physical gym locations with capacity & addresses for offline workouts
// 5. 'REVIEW' - Verified trainer ratings & feedback
// 6. 'SETTING' - System policies (cancellation windows, commission splits)
// 7. 'AUDIT_LOG' - Administrative audit logs

import mongoose from "mongoose";

const PlatformDataSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        "NOTIFICATION",
        "MESSAGE",
        "TRAINER_ASSIGNMENT",
        "GYM_LOCATION",
        "REVIEW",
        "SETTING",
        "AUDIT_LOG",
      ],
      index: true,
    },

    // 1. NOTIFICATION fields
    recipientId: {
      type: String,
      default: null,
      index: true,
    },
    senderId: {
      type: String,
      default: null,
      index: true,
    },
    senderName: {
      type: String,
      default: "",
    },
    category: {
      type: String,
      enum: [
        "REGISTRATION",
        "APPROVAL",
        "ASSIGNMENT",
        "TRAINER_ASSIGNMENT",
        "WORKOUT",
        "DIET",
        "APPOINTMENT",
        "BOOKING",
        "PAYMENT",
        "PACKAGE",
        "SESSION_CREDIT",
        "MESSAGE",
        "ADMIN",
        "SYSTEM",
        "GENERAL",
      ],
      default: "SYSTEM",
      index: true,
    },
    title: {
      type: String,
      default: "",
    },
    message: {
      type: String,
      default: "",
    },
    link: {
      type: String,
      default: "",
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },

    // 2. MESSAGE (1-on-1 Chat) fields
    conversationId: {
      type: String,
      default: null,
      index: true,
    },
    text: {
      type: String,
      default: "",
    },
    sentAt: {
      type: Date,
      default: Date.now,
    },

    // 3. TRAINER_ASSIGNMENT fields
    traineeId: {
      type: String,
      default: null,
      index: true,
    },
    trainerId: {
      type: String,
      default: null,
      index: true,
    },
    assignedBy: {
      type: String,
      default: null,
    },
    assignmentStatus: {
      type: String,
      enum: ["ACTIVE", "PREVIOUS"],
      default: "ACTIVE",
    },

    // 4. GYM_LOCATION fields
    name: {
      type: String,
      default: "",
    },
    code: {
      type: String,
      default: "",
      index: true,
    },
    city: {
      type: String,
      default: "Mumbai",
      index: true,
    },
    area: {
      type: String,
      default: "",
    },
    address: {
      type: String,
      default: "",
    },
    capacityPerSlot: {
      type: Number,
      default: 15,
    },
    facilities: {
      type: [String],
      default: ["Free Weights", "Cardio Zone", "Steam & Sauna", "Locker Room"],
    },
    operatingHours: {
      type: String,
      default: "06:00 AM - 10:00 PM (IST)",
    },
    contactPhone: {
      type: String,
      default: "+91 98200 11223",
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },

    // 5. REVIEW fields
    rating: {
      type: Number,
      default: 5,
    },
    comment: {
      type: String,
      default: "",
    },

    // 6. SETTING fields
    settingKey: {
      type: String,
      default: null,
      index: true,
    },
    settingValue: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },

    // 7. AUDIT_LOG fields
    adminId: {
      type: String,
      default: null,
    },
    action: {
      type: String,
      default: "",
    },
    targetType: {
      type: String,
      default: "",
    },
    targetId: {
      type: String,
      default: "",
    },
    details: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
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

// Compound indexes
PlatformDataSchema.index({ type: 1, recipientId: 1, isRead: 1 });
PlatformDataSchema.index({ type: 1, conversationId: 1, createdAt: 1 });
PlatformDataSchema.index({ type: 1, traineeId: 1, trainerId: 1 });

export default mongoose.models.PlatformData ||
  mongoose.model("PlatformData", PlatformDataSchema, "platform_data");
