// FEATURE: TRAINING & SESSION PACKAGE MODEL
// Collection 3/5: 'training'
// Unified training collection using a 'type' discriminator to store:
// 1. 'WORKOUT_PLAN' - Workout routines & exercise schedules
// 2. 'DIET_CHART' - Nutrition charts & meal breakdowns
// 3. 'WORKOUT_TASK' - Assigned daily trainee tasks & completion states
// 4. 'PROGRESS_LOG' - Weight, measurement & fitness milestones
// 5. 'SESSION_PACKAGE' - Platform package definitions (Admin created)
// 6. 'PACKAGE_PURCHASE' - Trainee purchased packages with atomic remaining credits
// 7. 'SESSION_TRANSACTION' - Immutable session credit movement ledger

import mongoose from "mongoose";

const TrainingSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: [
        "WORKOUT_PLAN",
        "DIET_CHART",
        "WORKOUT_TASK",
        "PROGRESS_LOG",
        "SESSION_PACKAGE",
        "PACKAGE_PURCHASE",
        "SESSION_TRANSACTION",
      ],
      index: true,
    },

    // Common references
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
    title: {
      type: String,
      default: "",
    },
    description: {
      type: String,
      default: "",
    },

    // 1. WORKOUT_PLAN fields
    durationWeeks: { type: Number, default: 4 },
    difficulty: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Intermediate",
    },
    scheduleDays: { type: [String], default: [] },
    isActive: { type: Boolean, default: true },
    exercises: [
      {
        name: String,
        sets: Number,
        reps: String,
        weightKg: Number,
        restSeconds: Number,
        instructions: String,
      },
    ],

    // 2. DIET_CHART fields
    dailyCalories: { type: Number, default: 2200 },
    targetProtein: { type: Number, default: 140 },
    targetCarbs: { type: Number, default: 220 },
    targetFats: { type: Number, default: 60 },
    waterIntakeLiters: { type: Number, default: 3.5 },
    instructions: { type: String, default: "" },
    meals: [
      {
        mealType: String, // BREAKFAST, LUNCH, SNACK, DINNER
        timing: String,
        items: String,
        calories: Number,
        proteinGrams: Number,
      },
    ],

    // 3. WORKOUT_TASK fields
    dayOfWeek: { type: String, default: "Monday" },
    status: {
      type: String,
      enum: ["PENDING", "COMPLETED", "ACTIVE", "EXPIRED", "DEPLETED", "CANCELLED"],
      default: "PENDING",
      index: true,
    },
    deadline: { type: Date, default: null },
    completedAt: { type: Date, default: null },

    // 4. PROGRESS_LOG fields
    weightKg: { type: Number, default: null },
    waistCm: { type: Number, default: null },
    bodyFatPercent: { type: Number, default: null },
    workoutCompletionRate: { type: Number, default: null },
    notes: { type: String, default: "" },
    loggedAt: { type: Date, default: Date.now },

    // 5. SESSION_PACKAGE (Template) fields
    priceINR: { type: Number, default: 4999 },
    sessionCount: { type: Number, default: 4 },
    validityDays: { type: Number, default: 30 },
    benefits: { type: [String], default: [] },

    // 6. PACKAGE_PURCHASE (Trainee Active Balance) fields
    packageId: { type: String, default: null, index: true },
    packageName: { type: String, default: "" },
    paymentId: { type: String, default: null },
    totalCredits: { type: Number, default: 0 },
    completedCredits: { type: Number, default: 0 },
    remainingCredits: { type: Number, default: 0 },
    reservedCredits: { type: Number, default: 0 },
    pricePaidINR: { type: Number, default: 0 },
    expiresAt: { type: Date, default: null, index: true },

    // 7. SESSION_TRANSACTION (Credit Ledger) fields
    purchaseId: { type: String, default: null, index: true },
    appointmentId: { type: String, default: null, index: true },
    transactionType: {
      type: String,
      enum: [
        "PURCHASE",
        "RESERVE",
        "RELEASE",
        "DEDUCT",
        "REFUND",
        "ADJUSTMENT",
      ],
      default: "PURCHASE",
    },
    sessionDelta: { type: Number, default: 0 },
    previousBalance: { type: Number, default: 0 },
    newBalance: { type: Number, default: 0 },
    reason: { type: String, default: "" },
    performedBy: { type: String, default: "system" },
  },
  {
    timestamps: true,
    strict: false,
  }
);

// Compound indexes for rapid lookups
TrainingSchema.index({ type: 1, traineeId: 1, status: 1 });
TrainingSchema.index({ type: 1, trainerId: 1 });
TrainingSchema.index({ type: 1, isActive: 1 });

export default mongoose.models.Training ||
  mongoose.model("Training", TrainingSchema, "training");
