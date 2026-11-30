// FEATURE: USER MANAGEMENT MODEL
// Collection 1/5: 'users'
// Consolidates Admin, Trainer, and Trainee accounts, profiles, authentication,
// onboarding fitness metrics, goals, and role-based account statuses.

import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
    },
    role: {
      type: String,
      enum: ["trainee", "trainer", "admin"],
      default: "trainee",
      index: true,
    },
    phone: {
      type: String,
      default: "",
    },
    avatar: {
      type: String,
      default: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80",
    },
    status: {
      type: String,
      enum: ["active", "suspended", "pending"],
      default: "active",
      index: true,
    },

    // TRAINEE ONBOARDING & PROFILE (Embedded in 'users' collection)
    approvalStatus: {
      type: String,
      enum: ["PENDING", "APPROVED", "REJECTED"],
      default: "APPROVED", // existing users active, new self-registered marked PENDING
      index: true,
    },
    assignedTrainerId: {
      type: String,
      default: null,
      index: true,
    },
    assignedTrainerName: {
      type: String,
      default: null,
    },
    assignedAt: {
      type: Date,
      default: null,
    },

    // Step 2: Personal Information
    dateOfBirth: { type: String, default: "" }, // YYYY-MM-DD
    age: { type: Number, default: null },
    gender: { type: String, default: "Prefer not to say" },
    bloodGroup: {
      type: String,
      enum: ["", "A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"],
      default: "",
    },
    city: { type: String, default: "" },
    emergencyContact: { type: String, default: "" },

    // Step 3: Body Measurements
    currentWeightKg: { type: Number, default: 70 },
    weightKg: { type: Number, default: 70 },
    heightCm: { type: Number, default: 172 },
    targetWeightKg: { type: Number, default: 65 },
    waistCm: { type: Number, default: null },
    bodyFatPercent: { type: Number, default: null },
    bmi: { type: Number, default: 23.6 },
    currentFitnessLevel: { type: String, default: "Beginner" },

    // Step 4: Fitness Goals
    primaryGoal: { type: String, default: "General Fitness" },
    secondaryGoals: { type: [String], default: [] },
    targetDate: { type: String, default: "" },
    targetWeightChangeKg: { type: Number, default: 0 },
    goalMotivation: { type: String, default: "" },
    focusAreas: { type: [String], default: [] },
    workoutIntensity: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      default: "Beginner",
    },

    // Step 5: Fitness Experience
    previousGymExperience: { type: Boolean, default: false },
    exerciseDurationMonths: { type: Number, default: 0 },
    weeklyWorkoutDays: { type: Number, default: 3 },
    preferredWorkoutDuration: { type: String, default: "45-60 mins" },
    preferredWorkoutTiming: { type: String, default: "Morning (07:00 - 09:00 AM)" },
    sessionTypePreference: { type: String, default: "Personal Training (1-on-1)" },

    // Step 6: Training Preferences (Online / Offline)
    preferredTrainingMode: {
      type: String,
      enum: ["ONLINE", "OFFLINE", "BOTH"],
      default: "BOTH",
      index: true,
    },
    preferredGymLocationId: { type: String, default: "gym-mumbai-01" },
    homeEquipment: { type: [String], default: [] },

    // Step 7: Health & Lifestyle
    injuriesOrLimitations: { type: String, default: "None" },
    medicalConditions: { type: String, default: "None" },
    exercisesToAvoid: { type: String, default: "None" },
    dailySleepHours: { type: Number, default: 7 },
    dailyActivityLevel: { type: String, default: "Moderately Active" },
    dietaryPreference: {
      type: String,
      enum: ["Vegetarian", "Non-Vegetarian", "Vegan", "Eggetarian", "Other"],
      default: "Vegetarian",
    },
    foodAllergies: { type: [String], default: [] },
    dietaryRestrictions: { type: String, default: "" },

    // TRAINER-SPECIFIC FIELDS (Embedded in 'users' collection)
    headline: { type: String, default: "" },
    bio: { type: String, default: "" },
    experienceYears: { type: Number, default: 0 },
    hourlyRate: { type: Number, default: 2000 },
    onlineHourlyRate: { type: Number, default: 1800 },
    offlineHourlyRate: { type: Number, default: 2200 },
    rating: { type: Number, default: 4.9 },
    reviewCount: { type: Number, default: 0 },
    specializations: { type: [String], default: [] },
    certifications: {
      type: [
        {
          title: String,
          org: String,
          year: Number,
        },
      ],
      default: [],
    },
    location: { type: String, default: "Pan-India (IST)" },
    languages: { type: [String], default: ["English", "Hindi"] },
    isVerified: { type: Boolean, default: true },
    verificationStatus: {
      type: String,
      enum: ["APPROVED", "PENDING", "REJECTED"],
      default: "APPROVED",
      index: true,
    },
    workingHoursStart: { type: String, default: "06:00" },
    workingHoursEnd: { type: String, default: "21:00" },
    availableDays: {
      type: [String],
      default: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
    },
  },
  {
    timestamps: true,
    strict: false,
  }
);

// Compound index for fast role & status queries
UserSchema.index({ role: 1, status: 1 });
UserSchema.index({ role: 1, assignedTrainerId: 1 });

export default mongoose.models.User || mongoose.model("User", UserSchema, "users");
