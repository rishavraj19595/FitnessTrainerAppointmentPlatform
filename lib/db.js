// FEATURE: CENTRALIZED DATABASE & BUSINESS ENGINE
// Coordinates operations across the EXACT 5 MongoDB Collections:
// 1. 'users'         -> User account, auth, trainer & trainee fitness profiles
// 2. 'appointments'  -> Online & Offline bookings, check-in, meeting links, attendance
// 3. 'training'      -> Workouts, Diets, Tasks, Progress, Packages & Credit Ledger
// 4. 'payments'      -> Razorpay transactions, earnings splits, refunds
// 5. 'platform_data' -> Notifications, 1-on-1 Chat, Gym Locations, Assignments

import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectToDatabase from "./mongodb.js";
import {
  calculateSessionCancellationRefund,
  evaluateTrainerSlots,
  DEFAULT_TRAINER_SLOTS,
} from "./utils.js";
import {
  User,
  Appointment,
  Training,
  Payment,
  PlatformData,
} from "../models/index.js";

const isServerless = Boolean(
  process.env.NETLIFY ||
  process.env.AWS_LAMBDA_FUNCTION_NAME ||
  process.env.VERCEL
);
const DB_DIR = isServerless ? "/tmp" : process.cwd();
const DB_FILE = path.join(DB_DIR, ".fitpulse_mongo.json");

let memoryDb = null;

// Ensure Mongoose connection is ready
async function ensureDb() {
  try {
    if (mongoose.connection?.readyState === 1) return true;
    const conn = await connectToDatabase();
    return Boolean(conn && mongoose.connection.readyState === 1);
  } catch (err) {
    return false;
  }
}

function idFilter(id) {
  return mongoose.isValidObjectId(id) ? { $or: [{ id }, { _id: id }] } : { id };
}

function buildMonthlyRevenueSeries(payments = [], multiplier = 1) {
  const validPayments = payments.filter((p) => !p.status || p.status === "SUCCESS");
  if (validPayments.length === 0) {
    const label = new Date().toLocaleDateString("en-IN", {
      month: "short",
      timeZone: "Asia/Kolkata",
    });
    return [{ month: label, revenue: 0 }];
  }

  const monthBuckets = new Map();
  const dayBuckets = new Map();

  for (const p of validPayments) {
    const rawDate = p.paidAt || p.createdAt || p.date;
    if (!rawDate) continue;
    const d = new Date(rawDate);
    if (Number.isNaN(d.getTime())) continue;

    const istDate = new Date(d.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
    const year = istDate.getFullYear();
    const monthIdx = String(istDate.getMonth() + 1).padStart(2, "0");
    const dayIdx = String(istDate.getDate()).padStart(2, "0");

    const monthKey = `${year}-${monthIdx}`;
    if (!monthBuckets.has(monthKey)) {
      monthBuckets.set(monthKey, {
        month: istDate.toLocaleDateString("en-IN", { month: "short", year: "2-digit" }),
        revenue: 0,
      });
    }
    monthBuckets.get(monthKey).revenue += Math.round((Number(p.amount) || 0) * multiplier);

    const dayKey = `${year}-${monthIdx}-${dayIdx}`;
    if (!dayBuckets.has(dayKey)) {
      dayBuckets.set(dayKey, {
        month: istDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
        revenue: 0,
      });
    }
    dayBuckets.get(dayKey).revenue += Math.round((Number(p.amount) || 0) * multiplier);
  }

  // If payments span multiple months, render monthly comparison bars; if all settled in one month, show chronological daily bars
  const activeBuckets = monthBuckets.size > 1 ? monthBuckets : dayBuckets;
  return Array.from(activeBuckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, val]) => val);
}

// In-memory / JSON fallback database
function getInitialData() {
  const salt = bcrypt.genSaltSync(10);
  const hashPass = (pw) => bcrypt.hashSync(pw, salt);
  const defaultPasswordHash = hashPass("Password123!");

  return {
    users: [
      {
        id: "usr-admin-1",
        name: "Devendra Singhal (Admin)",
        email: "admin@fitpulse.in",
        password: defaultPasswordHash,
        role: "admin",
        phone: "+91 98765 43210",
        avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&auto=format&fit=crop&q=80",
        status: "active",
        approvalStatus: "APPROVED",
        createdAt: new Date().toISOString(),
      },
      {
        id: "usr-trainer-1",
        name: "Vikram Malhotra",
        email: "vikram@fitpulse.in",
        password: defaultPasswordHash,
        role: "trainer",
        phone: "+91 98201 12345",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80",
        status: "active",
        isVerified: true,
        verificationStatus: "APPROVED",
        hourlyRate: 2500,
        specializations: ["Strength Training", "Hypertrophy", "Powerlifting"],
        createdAt: new Date().toISOString(),
      },
      {
        id: "usr-trainer-2",
        name: "Ananya Sen",
        email: "ananya@fitpulse.in",
        password: defaultPasswordHash,
        role: "trainer",
        phone: "+91 98450 67890",
        avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80",
        status: "active",
        isVerified: true,
        verificationStatus: "APPROVED",
        hourlyRate: 2200,
        specializations: ["Yoga", "Mobility", "Fat Loss"],
        createdAt: new Date().toISOString(),
      },
      {
        id: "usr-trainer-3",
        name: "Rohit Sharma",
        email: "rohit@fitpulse.in",
        password: defaultPasswordHash,
        role: "trainer",
        phone: "+91 98111 22334",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80",
        status: "active",
        isVerified: true,
        verificationStatus: "APPROVED",
        hourlyRate: 2000,
        specializations: ["CrossFit", "HIIT", "Endurance"],
        createdAt: new Date().toISOString(),
      },
      {
        id: "usr-trainer-4",
        name: "Priya Nair",
        email: "priya@fitpulse.in",
        password: defaultPasswordHash,
        role: "trainer",
        phone: "+91 98480 99887",
        avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&auto=format&fit=crop&q=80",
        status: "active",
        isVerified: true,
        verificationStatus: "APPROVED",
        hourlyRate: 1800,
        specializations: ["Pilates", "Core Stability", "Post-Rehab"],
        createdAt: new Date().toISOString(),
      },
      {
        id: "usr-trainee-1",
        name: "Rahul Verma",
        email: "rahul@gmail.com",
        password: defaultPasswordHash,
        role: "trainee",
        phone: "+91 99887 76655",
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80",
        status: "active",
        approvalStatus: "APPROVED",
        assignedTrainerId: "usr-trainer-1",
        fitnessGoal: "Weight Loss & Muscle Building",
        trainingModePreference: "BOTH",
        preferredGymId: "gym-mumbai-01",
        createdAt: new Date().toISOString(),
      },
      {
        id: "usr-trainee-2",
        name: "Sneha Patel",
        email: "sneha@gmail.com",
        password: defaultPasswordHash,
        role: "trainee",
        phone: "+91 98777 66554",
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=80",
        status: "active",
        approvalStatus: "APPROVED",
        assignedTrainerId: "usr-trainer-2",
        fitnessGoal: "Flexibility & Posture Correction",
        trainingModePreference: "ONLINE",
        createdAt: new Date().toISOString(),
      },
    ],
    appointments: [],
    training: [],
    payments: [],
    platform_data: [],
  };
}

function loadDb() {
  if (memoryDb) return memoryDb;
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      memoryDb = JSON.parse(data);
      return memoryDb;
    }
  } catch (err) {}
  memoryDb = getInitialData();
  saveDb(memoryDb);
  return memoryDb;
}

function saveDb(data) {
  memoryDb = data;
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {}
}

export const dbService = {
  // =========================================================================
  // 1. USERS & FITNESS PROFILES ('users' collection)
  // =========================================================================

  async getAllUsers() {
    if (await ensureDb()) {
      const users = await User.find({}).lean();
      if (users.length) return users.map((u) => ({ ...u, id: u.id || u._id?.toString() }));
    }
    return loadDb().users;
  },

  async findUserByEmail(email) {
    if (!email) return null;
    const clean = email.toLowerCase().trim();
    if (await ensureDb()) {
      const u = await User.findOne({ email: clean }).lean();
      if (u) return { ...u, id: u.id || u._id?.toString() };
    }
    return (loadDb().users || []).find((u) => u.email?.toLowerCase().trim() === clean) || null;
  },

  async findUserById(id) {
    if (!id) return null;
    if (await ensureDb()) {
      const isOid = mongoose.isValidObjectId(id);
      const query = isOid ? { $or: [{ id }, { _id: id }] } : { id };
      const u = await User.findOne(query).lean();
      if (u) return { ...u, id: u.id || u._id?.toString() };
    }
    return (loadDb().users || []).find((u) => u.id === id) || null;
  },

  async createUser(userData) {
    const email = userData.email?.toLowerCase().trim();
    const existing = await this.findUserByEmail(email);
    if (existing) {
      throw new Error("A user with this email address already exists.");
    }

    const role = userData.role || "trainee";
    const id = userData.id || `usr-${role}-${Date.now()}`;
    const salt = bcrypt.genSaltSync(10);
    const password = userData.password
      ? userData.password.startsWith("$2a$") || userData.password.startsWith("$2b$")
        ? userData.password
        : bcrypt.hashSync(userData.password, salt)
      : bcrypt.hashSync("Password123!", salt);

    let bmi = null;
    const weightVal = Number(userData.currentWeightKg ?? userData.weightKg) || null;
    const heightVal = Number(userData.heightCm) || null;
    if (heightVal && weightVal) {
      const hM = heightVal / 100;
      bmi = parseFloat((weightVal / (hM * hM)).toFixed(1));
    }

    let computedAge = Number(userData.age) || null;
    if (!computedAge && userData.dateOfBirth) {
      const dob = new Date(userData.dateOfBirth);
      if (!Number.isNaN(dob.getTime())) {
        const diff = Date.now() - dob.getTime();
        computedAge = Math.max(12, Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000)));
      }
    }

    const dietRaw = String(userData.dietaryPreference || "Vegetarian").toLowerCase();
    const dietMap = {
      vegetarian: "Vegetarian",
      "non-vegetarian": "Non-Vegetarian",
      non_vegetarian: "Non-Vegetarian",
      vegan: "Vegan",
      eggetarian: "Eggetarian",
      other: "Other",
      jain: "Vegetarian",
    };
    const safeDiet = dietMap[dietRaw] || "Vegetarian";

    const intensityRaw = String(userData.workoutIntensity || userData.fitnessLevel || userData.trainingExperience || "Beginner").toLowerCase();
    const intensityMap = {
      beginner: "Beginner",
      intermediate: "Intermediate",
      advanced: "Advanced",
      moderate: "Intermediate",
    };
    const safeIntensity = intensityMap[intensityRaw] || "Beginner";

    const modeRaw = String(userData.preferredTrainingMode || userData.trainingModePreference || "BOTH").toUpperCase();
    const safeMode = ["ONLINE", "OFFLINE", "BOTH"].includes(modeRaw) ? modeRaw : "BOTH";

    const targetWeightVal = Number(userData.targetWeightKg) || null;
    const medSummary = [
      userData.medicalConditions && userData.medicalConditions !== "None" ? `Conditions: ${userData.medicalConditions}` : "",
      userData.injuriesOrLimitations && userData.injuriesOrLimitations !== "None" ? `Injuries: ${userData.injuriesOrLimitations}` : "",
      userData.exercisesToAvoid && userData.exercisesToAvoid !== "None" ? `Avoid: ${userData.exercisesToAvoid}` : "",
      userData.medicalConsiderations && userData.medicalConsiderations !== "None" ? userData.medicalConsiderations : "",
    ]
      .filter(Boolean)
      .join(" | ");

    const newUser = {
      id,
      name: userData.name,
      email,
      password,
      role,
      phone: userData.phone || "",
      avatar: userData.avatar || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(userData.name)}`,
      status: userData.status || "active",
      approvalStatus: role === "trainee" ? userData.approvalStatus || "APPROVED" : "APPROVED",
      dateOfBirth: userData.dateOfBirth || "",
      age: computedAge,
      gender: userData.gender || "Prefer not to say",
      bloodGroup: userData.bloodGroup || "",
      city: userData.city || "",
      emergencyContact: userData.emergencyContact || "",
      currentWeightKg: weightVal || 70,
      weightKg: weightVal || 70,
      heightCm: heightVal || 172,
      targetWeightKg: targetWeightVal || 65,
      waistCm: Number(userData.waistCm) || null,
      bodyFatPercent: Number(userData.bodyFatPercent ?? userData.bodyFatPercentage) || null,
      bmi: bmi || 23.6,
      currentFitnessLevel: userData.currentFitnessLevel || userData.fitnessLevel || safeIntensity,
      fitnessLevel: userData.fitnessLevel || userData.trainingExperience || safeIntensity,
      trainingExperience: userData.trainingExperience || userData.fitnessLevel || safeIntensity,
      primaryGoal: userData.primaryGoal || userData.fitnessGoal || "General Fitness",
      secondaryGoals: userData.secondaryGoals || [],
      fitnessGoal: userData.fitnessGoal || userData.primaryGoal || "General Fitness",
      targetDate: userData.targetDate || "",
      targetWeightChangeKg: weightVal && targetWeightVal ? parseFloat((targetWeightVal - weightVal).toFixed(1)) : 0,
      goalMotivation: userData.goalMotivation || "",
      workoutIntensity: safeIntensity,
      previousGymExperience: Boolean(userData.previousGymExperience ?? userData.priorGymExperience),
      weeklyWorkoutDays: Number(userData.weeklyWorkoutDays ?? userData.workoutDaysPerWeek) || 3,
      preferredWorkoutDuration: userData.preferredWorkoutDuration || "45-60 mins",
      preferredWorkoutTiming: userData.preferredWorkoutTiming || userData.preferredTimeOfDay || "Morning (07:00 - 09:00 AM)",
      sessionTypePreference: userData.sessionTypePreference || "Personal Training (1-on-1)",
      preferredTrainingMode: safeMode,
      trainingModePreference: safeMode,
      preferredGymLocationId: userData.preferredGymLocationId || userData.preferredGymId || "gym-mumbai-01",
      assignedTrainerId: userData.assignedTrainerId || null,
      homeEquipment: userData.homeEquipment || userData.homeEquipmentAvailable || [],
      injuriesOrLimitations: userData.injuriesOrLimitations || "None",
      medicalConditions: userData.medicalConditions || "None",
      exercisesToAvoid: userData.exercisesToAvoid || "None",
      medicalConsiderations: medSummary || "None reported",
      dailySleepHours: Number(userData.dailySleepHours) || 7,
      dailyActivityLevel: userData.dailyActivityLevel || userData.activityLevel || "Moderately Active",
      dietaryPreference: safeDiet,
      foodAllergies: Array.isArray(userData.foodAllergies)
        ? userData.foodAllergies
        : typeof userData.foodAllergies === "string" && userData.foodAllergies.trim()
        ? userData.foodAllergies.split(",").map((s) => s.trim()).filter(Boolean)
        : [],
      dailyWaterIntakeLiters: Number(userData.dailyWaterIntakeLiters) || 3,
      isVerified: role === "trainer" ? Boolean(userData.isVerified) : true,
      verificationStatus: role === "trainer" ? (userData.isVerified ? "APPROVED" : "PENDING") : "APPROVED",
      hourlyRate: Number(userData.hourlyRate) || (role === "trainer" ? 2000 : 0),
      specializations: userData.specializations || [],
      experienceYears: Number(userData.experienceYears) || 0,
      createdAt: new Date(),
    };

    if (await ensureDb()) {
      await User.create(newUser);
    }
    const db = loadDb();
    db.users.push(newUser);
    saveDb(db);

    // Notify Admins of new trainee signup
    if (role === "trainee") {
      await this.createNotification({
        recipientId: "usr-admin-1",
        senderId: newUser.id,
        senderName: newUser.name,
        category: "ADMIN",
        title: "New Trainee Registered",
        message: `${newUser.name} registered and submitted their fitness onboarding profile. Approval required.`,
        link: "/admin/trainees",
      });
    }

    return newUser;
  },

  async updateUserStatus(userId, status) {
    if (await ensureDb()) {
      const isOid = mongoose.isValidObjectId(userId);
      const query = isOid ? { $or: [{ id: userId }, { _id: userId }] } : { id: userId };
      await User.updateOne(query, { $set: { status } });
    }
    const db = loadDb();
    const u = db.users.find((user) => user.id === userId);
    if (u) {
      u.status = status;
      saveDb(db);
    }
    return { success: true, userId, status };
  },

  async updateTraineeApproval(traineeId, approvalStatus) {
    if (await ensureDb()) {
      const isOid = mongoose.isValidObjectId(traineeId);
      const query = isOid ? { $or: [{ id: traineeId }, { _id: traineeId }] } : { id: traineeId };
      await User.updateOne(query, { $set: { approvalStatus } });
    }
    const db = loadDb();
    const trainee = db.users.find((u) => u.id === traineeId);
    if (trainee) {
      trainee.approvalStatus = approvalStatus;
      saveDb(db);
    }

    await this.createNotification({
      recipientId: traineeId,
      senderId: "usr-admin-1",
      senderName: "FitPulse Admin",
      category: "SYSTEM",
      title: `Account Approval: ${approvalStatus}`,
      message:
        approvalStatus === "APPROVED"
          ? "Your fitness account has been approved by the admin! You can now book sessions and receive training plans."
          : "Your account registration status has been updated. Please contact support if you need assistance.",
      link: "/trainee/dashboard",
    });

    return { success: true, traineeId, approvalStatus };
  },

  async assignTrainerToTrainee({ traineeId, trainerId, adminId = "usr-admin-1" }) {
    const trainer = await this.findUserById(trainerId);
    if (!trainer) throw new Error("Trainer not found");
    const trainee = await this.findUserById(traineeId);
    if (!trainee) throw new Error("Trainee not found");

    const previousTrainerId = trainee.assignedTrainerId;

    if (await ensureDb()) {
      await User.updateOne(
        { $or: [{ id: traineeId }, { _id: mongoose.isValidObjectId(traineeId) ? traineeId : null }] },
        { $set: { assignedTrainerId: trainerId, approvalStatus: "APPROVED" } }
      );

      await PlatformData.create({
        type: "TRAINER_ASSIGNMENT",
        traineeId,
        trainerId,
        assignedBy: adminId,
        status: "ACTIVE",
        assignedAt: new Date(),
      });
    }

    const db = loadDb();
    const t = db.users.find((u) => u.id === traineeId);
    if (t) {
      t.assignedTrainerId = trainerId;
      t.approvalStatus = "APPROVED";
      saveDb(db);
    }

    // Notify Trainer
    await this.createNotification({
      recipientId: trainerId,
      senderId: adminId,
      senderName: "FitPulse Admin",
      category: "TRAINER_ASSIGNMENT",
      title: "New Trainee Assigned",
      message: `${trainee.name} has been assigned to you for coaching. Check their fitness goals and onboarding profile.`,
      link: "/trainer/trainees",
    });

    // Notify Trainee
    await this.createNotification({
      recipientId: traineeId,
      senderId: adminId,
      senderName: "FitPulse Admin",
      category: "TRAINER_ASSIGNMENT",
      title: "Coach Assigned",
      message: `Coach ${trainer.name} has been assigned to guide your fitness journey!`,
      link: "/trainee/trainers",
    });

    if (previousTrainerId && previousTrainerId !== trainerId) {
      await this.createNotification({
        recipientId: previousTrainerId,
        senderId: adminId,
        senderName: "FitPulse Admin",
        category: "SYSTEM",
        title: "Trainee Reassigned",
        message: `${trainee.name} has been reassigned to Coach ${trainer.name}.`,
        link: "/trainer/trainees",
      });
    }

    return { success: true, traineeId, trainerId, trainerName: trainer.name };
  },

  async assignTraineeToTrainer(traineeId, trainerId) {
    return this.assignTrainerToTrainee({ traineeId, trainerId });
  },

  async updateTrainerVerification(trainerProfileId, status) {
    const isApproved = status === "APPROVED";
    const update = {
      verificationStatus: status,
      isVerified: isApproved,
    };
    if (await ensureDb()) {
      const isOid = mongoose.isValidObjectId(trainerProfileId);
      const query = isOid ? { $or: [{ id: trainerProfileId }, { _id: trainerProfileId }] } : { id: trainerProfileId };
      await User.updateOne(query, { $set: update });
    }
    const db = loadDb();
    const u = db.users.find((user) => user.id === trainerProfileId);
    if (u) {
      Object.assign(u, update);
      saveDb(db);
    }
    return u || { id: trainerProfileId, ...update };
  },

  async createTrainerByAdmin(payload) {
    const salt = bcrypt.genSaltSync(10);
    const password = payload.password || "Password123!";
    const hashedPassword = bcrypt.hashSync(password, salt);

    const trainerData = {
      ...payload,
      password: hashedPassword,
      role: "trainer",
      status: "active",
      approvalStatus: "APPROVED",
      isVerified: true,
      verificationStatus: "APPROVED",
    };
    const created = await this.createUser(trainerData);
    return { user: created, trainer: created };
  },

  async createTraineeByAdmin(payload) {
    const salt = bcrypt.genSaltSync(10);
    const password = payload.password || "Password123!";
    const hashedPassword = bcrypt.hashSync(password, salt);

    const traineeData = {
      ...payload,
      password: hashedPassword,
      role: "trainee",
      status: "active",
      approvalStatus: "APPROVED",
    };
    const created = await this.createUser(traineeData);
    return { user: created, trainee: created };
  },

  async updateTraineeProfile(userId, profileData) {
    const existing = await this.findUserById(userId);
    const weightVal = Number(profileData.currentWeightKg ?? profileData.weightKg ?? existing?.currentWeightKg ?? existing?.weightKg) || null;
    const heightVal = Number(profileData.heightCm ?? existing?.heightCm) || null;
    const targetWeightVal = Number(profileData.targetWeightKg ?? existing?.targetWeightKg) || null;

    let bmi = existing?.bmi || null;
    if (heightVal && weightVal) {
      const hM = heightVal / 100;
      bmi = parseFloat((weightVal / (hM * hM)).toFixed(1));
    }

    const update = {
      ...profileData,
      ...(weightVal ? { currentWeightKg: weightVal, weightKg: weightVal } : {}),
      ...(heightVal ? { heightCm: heightVal } : {}),
      ...(targetWeightVal ? { targetWeightKg: targetWeightVal } : {}),
      ...(weightVal && targetWeightVal ? { targetWeightChangeKg: parseFloat((targetWeightVal - weightVal).toFixed(1)) } : {}),
      ...(bmi ? { bmi } : {}),
    };

    if (await ensureDb()) {
      await User.updateOne(idFilter(userId), { $set: update });
    }
    const db = loadDb();
    const u = db.users.find((user) => user.id === userId);
    if (u) {
      Object.assign(u, update);
      saveDb(db);
    }

    // Notify assigned trainer when trainee updates health/weight details
    const trainerId = existing?.assignedTrainerId;
    if (trainerId) {
      await this.createNotification({
        recipientId: trainerId,
        senderId: userId,
        senderName: existing?.name || "Trainee",
        category: "SYSTEM",
        title: "Trainee Profile Updated",
        message: `${existing?.name || "Your trainee"} updated their fitness profile (Weight: ${weightVal || "—"}kg, Target: ${targetWeightVal || "—"}kg${update.bloodGroup ? `, Blood Group: ${update.bloodGroup}` : ""}).`,
        link: "/trainer/trainees",
      });
    }

    return { success: true, userId, updated: update };
  },

  async getTrainers(filters = {}) {
    let trainers = [];
    if (await ensureDb()) {
      const query = { role: "trainer" };
      if (filters.verifiedOnly) query.isVerified = true;
      if (filters.status) query.status = filters.status;
      trainers = await User.find(query).lean();

      const apts = await Appointment.find({ status: { $ne: "CANCELLED" } }).lean();
      const trainees = await User.find({ role: "trainee" }).lean();

      trainers = trainers.map((t) => {
        const tid = t.id || t._id?.toString();
        const assignedIds = new Set(
          trainees.filter((tr) => tr.assignedTrainerId === tid).map((tr) => tr.id || tr._id?.toString())
        );
        apts.filter((a) => a.trainerId === tid).forEach((a) => assignedIds.add(a.traineeId));
        return {
          ...t,
          id: tid,
          userId: tid,
          totalClients: assignedIds.size,
        };
      });
    } else {
      trainers = (loadDb().users || [])
        .filter((u) => u.role === "trainer")
        .map((t) => ({ ...t, userId: t.id }));
      if (filters.verifiedOnly) trainers = trainers.filter((t) => t.isVerified);
    }

    if (filters.search) {
      const q = filters.search.toLowerCase();
      trainers = trainers.filter(
        (t) =>
          t.name?.toLowerCase().includes(q) ||
          t.headline?.toLowerCase().includes(q) ||
          t.location?.toLowerCase().includes(q) ||
          (t.specializations || []).some((s) => s.toLowerCase().includes(q))
      );
    }
    if (filters.specialization) {
      const spec = filters.specialization.toLowerCase();
      trainers = trainers.filter((t) =>
        (t.specializations || []).some((s) => s.toLowerCase().includes(spec))
      );
    }
    if (filters.maxPrice) {
      const maxP = Number(filters.maxPrice);
      if (maxP > 0) trainers = trainers.filter((t) => (t.hourlyRate || 0) <= maxP);
    }
    return trainers;
  },

  async getTrainees(filters = {}) {
    if (typeof filters === "string") {
      filters = { trainerId: filters };
    }
    if (await ensureDb()) {
      const query = { role: "trainee" };
      if (filters.status) query.status = filters.status;
      if (filters.approvalStatus) query.approvalStatus = filters.approvalStatus;

      let bookedTraineeIds = [];
      if (filters.trainerId) {
        const trainerApts = await Appointment.find({
          trainerId: filters.trainerId,
          status: { $ne: "CANCELLED" },
        }).lean();
        bookedTraineeIds = [...new Set(trainerApts.map((a) => a.traineeId).filter(Boolean))];
        const oidMatches = bookedTraineeIds.filter((id) => mongoose.isValidObjectId(id));
        query.$or = [
          { assignedTrainerId: filters.trainerId },
          { id: { $in: bookedTraineeIds } },
          ...(oidMatches.length ? [{ _id: { $in: oidMatches } }] : []),
        ];
      }

      const trainees = await User.find(query).lean();
      const trainers = await User.find({ role: "trainer" }).lean();
      const trainerMap = new Map(trainers.map((tr) => [tr.id || tr._id?.toString(), tr]));

      const allApts = await Appointment.find({}).lean();

      return trainees.map((t) => {
        const tid = t.id || t._id?.toString();
        const myApts = allApts.filter((a) => a.traineeId === tid || a.traineeId === t._id?.toString());
        const markedApts = myApts.filter(
          (a) => a.attendanceRecord?.status === "PRESENT" || a.attendanceRecord?.status === "ABSENT" || a.status === "COMPLETED"
        );
        const presentApts = markedApts.filter(
          (a) => a.attendanceRecord?.status === "PRESENT" || a.status === "COMPLETED"
        );
        const attendanceRate = markedApts.length
          ? Math.round((presentApts.length / markedApts.length) * 100)
          : 100;

        const effectiveTrainerId =
          t.assignedTrainerId || myApts.find((a) => a.status !== "CANCELLED")?.trainerId || null;
        const assignedTrainer = effectiveTrainerId ? trainerMap.get(effectiveTrainerId) : null;

        return {
          ...t,
          id: tid,
          userId: tid,
          assignedTrainerId: effectiveTrainerId,
          trainerName: assignedTrainer?.name || "Unassigned",
          weightKg: t.currentWeightKg || t.weightKg || 70,
          targetWeightKg: t.targetWeightKg || 65,
          dietaryPreference: t.dietaryPreference || "Vegetarian",
          trainingExperience: t.fitnessLevel || t.trainingExperience || "Beginner",
          fitnessGoal: t.fitnessGoal || t.primaryGoal || "General Fitness",
          attendanceRate,
        };
      });
    }
    let trainees = (loadDb().users || [])
      .filter((u) => u.role === "trainee")
      .map((t) => ({ ...t, userId: t.id }));
    if (filters.trainerId) trainees = trainees.filter((t) => t.assignedTrainerId === filters.trainerId);
    return trainees;
  },

  async getTrainerByUserId(userId) {
    const trainer = await this.findUserById(userId);
    return trainer?.role === "trainer" ? trainer : null;
  },

  async getTraineeByUserId(userId) {
    const trainee = await this.findUserById(userId);
    if (!trainee || trainee.role !== "trainee") return null;

    let assignedTrainer = trainee.assignedTrainerId
      ? await this.findUserById(trainee.assignedTrainerId)
      : null;

    if (!assignedTrainer) {
      const bookings = await this.getBookings({ traineeId: trainee.id });
      const activeBooking = bookings.find((b) => b.status !== "CANCELLED");
      if (activeBooking?.trainerId) {
        assignedTrainer = await this.findUserById(activeBooking.trainerId);
      }
    }

    return {
      ...trainee,
      userId: trainee.id,
      weightKg: trainee.currentWeightKg || trainee.weightKg || 70,
      targetWeightKg: trainee.targetWeightKg || 65,
      trainingExperience: trainee.fitnessLevel || trainee.trainingExperience || "Beginner",
      medicalConsiderations:
        trainee.medicalConsiderations ||
        [trainee.medicalConditions, trainee.injuriesOrLimitations]
          .filter((x) => x && x !== "None")
          .join(" • ") ||
        "None reported",
      assignedTrainerId: assignedTrainer?.id || trainee.assignedTrainerId || null,
      assignedTrainer: assignedTrainer
        ? {
            id: assignedTrainer.id,
            name: assignedTrainer.name,
            email: assignedTrainer.email,
            avatar: assignedTrainer.avatar,
            headline: assignedTrainer.headline,
            specializations: assignedTrainer.specializations || [],
            hourlyRate: assignedTrainer.hourlyRate || 2000,
          }
        : null,
    };
  },

  // =========================================================================
  // 2. APPOINTMENTS & ATTENDANCE ('appointments' collection)
  // =========================================================================

  async getBookings(filters = {}) {
    if (await ensureDb()) {
      const query = {};
      if (filters.traineeId) query.traineeId = filters.traineeId;
      if (filters.trainerId) query.trainerId = filters.trainerId;
      if (filters.status) query.status = filters.status;
      if (filters.trainingMode) query.trainingMode = filters.trainingMode;
      if (filters.date) query.scheduledDate = filters.date;
      const apts = await Appointment.find(query).sort({ scheduledDate: -1, scheduledTime: -1 }).lean();

      const userIds = [...new Set(apts.flatMap((a) => [a.traineeId, a.trainerId]).filter(Boolean))];
      const oidMatches = userIds.filter((id) => mongoose.isValidObjectId(id));
      const users = await User.find(
        oidMatches.length ? { $or: [{ id: { $in: userIds } }, { _id: { $in: oidMatches } }] } : { id: { $in: userIds } }
      ).lean();
      const userMap = new Map();
      users.forEach((u) => {
        if (u.id) userMap.set(u.id, u);
        if (u._id) userMap.set(u._id.toString(), u);
      });

      return apts.map((a) => {
        const trainer = userMap.get(a.trainerId);
        const trainee = userMap.get(a.traineeId);
        const sDate = a.scheduledDate || a.date;
        const sTime = a.scheduledTime || a.startTime || "10:00 AM";
        const totalDays = Number(a.totalDays) || 15;
        const completedDays = Math.min(totalDays, Math.max(0, Number(a.completedDays) || (a.status === "COMPLETED" ? totalDays : 0)));
        const refundStats = calculateSessionCancellationRefund({
          amount: a.amount || 0,
          totalDays,
          completedDays,
          status: a.status,
        });
        return {
          ...a,
          id: a.id || a._id?.toString(),
          date: sDate,
          scheduledDate: sDate,
          startTime: sTime,
          scheduledTime: sTime,
          sessionType: a.sessionType || a.trainingMode || "ONLINE",
          trainerName: a.trainerName || trainer?.name || "Coach",
          traineeName: a.traineeName || trainee?.name || "Trainee",
          planTitle:
            a.planTitle ||
            (a.trainingMode
              ? `${a.trainingMode === "ONLINE" ? "Online Video" : "Offline Gym"} Consultation (${totalDays}-Day Program)`
              : `Personal Coaching (${totalDays}-Day Program)`),
          totalDays: refundStats.totalDays,
          completedDays: refundStats.completedDays,
          remainingDays: refundStats.remainingDays,
          completionPercent: refundStats.completionPercent,
          isCancellable: refundStats.isCancellable,
          refundAmount: a.cancellationDetails?.refundAmount ?? refundStats.refundAmount,
          usedDeduction: refundStats.usedDeduction,
          perDayRate: refundStats.perDayRate,
          maxCancellableDays: refundStats.maxCancellableDays,
        };
      });
    }
    let apts = loadDb().appointments || [];
    if (filters.traineeId) apts = apts.filter((a) => a.traineeId === filters.traineeId);
    if (filters.trainerId) apts = apts.filter((a) => a.trainerId === filters.trainerId);
    return apts;
  },

  async getBookingById(id) {
    if (!id) return null;
    if (await ensureDb()) {
      const isOid = mongoose.isValidObjectId(id);
      const query = isOid ? { $or: [{ id }, { _id: id }] } : { id };
      const apt = await Appointment.findOne(query).lean();
      if (apt) {
        const sDate = apt.scheduledDate || apt.date;
        const sTime = apt.scheduledTime || apt.startTime || "10:00 AM";
        return {
          ...apt,
          id: apt.id || apt._id?.toString(),
          date: sDate,
          scheduledDate: sDate,
          startTime: sTime,
          scheduledTime: sTime,
        };
      }
    }
    return (loadDb().appointments || []).find((a) => a.id === id) || null;
  },

  async getTrainerSlotAvailability({ trainerId, date }) {
    if (!trainerId || !date) {
      const slots = evaluateTrainerSlots(DEFAULT_TRAINER_SLOTS, []);
      return { slots, bookedSlots: [], availableSlots: slots.filter((s) => s.available).map((s) => s.slot) };
    }

    const trainer = await this.findUserById(trainerId);
    const trainerEnabledSlots =
      Array.isArray(trainer?.availableSlots) && trainer.availableSlots.length > 0
        ? trainer.availableSlots
        : DEFAULT_TRAINER_SLOTS;

    let bookedSlots = [];
    if (await ensureDb()) {
      const activeApts = await Appointment.find({
        trainerId,
        $or: [{ scheduledDate: date }, { date }],
        status: { $ne: "CANCELLED" },
      }).lean();
      bookedSlots = [
        ...new Set(
          activeApts
            .map((a) => a.scheduledTime || a.startTime)
            .filter(Boolean)
        ),
      ];
    } else {
      const db = loadDb();
      const activeApts = (db.appointments || []).filter(
        (a) =>
          a.trainerId === trainerId &&
          (a.scheduledDate === date || a.date === date) &&
          a.status !== "CANCELLED"
      );
      bookedSlots = [
        ...new Set(
          activeApts
            .map((a) => a.scheduledTime || a.startTime)
            .filter(Boolean)
        ),
      ];
    }

    const slots = evaluateTrainerSlots(trainerEnabledSlots, bookedSlots);
    return {
      trainerId,
      date,
      bookedSlots,
      availableSlots: slots.filter((s) => s.available).map((s) => s.slot),
      slots,
    };
  },

  async assertSlotAvailable({
    trainerId,
    scheduledDate,
    scheduledTime,
    traineeId = null,
    razorpayOrderId = null,
  }) {
    const trainer = await this.findUserById(trainerId);
    if (!trainer || trainer.role !== "trainer") {
      const err = new Error("Selected coach not found.");
      err.statusCode = 404;
      throw err;
    }

    const trainerEnabledSlots =
      Array.isArray(trainer.availableSlots) && trainer.availableSlots.length > 0
        ? trainer.availableSlots
        : DEFAULT_TRAINER_SLOTS;

    if (!trainerEnabledSlots.includes(scheduledTime)) {
      const err = new Error(
        `Slot unavailable: ${trainer.name} does not accept bookings at ${scheduledTime}. Please choose a green available slot.`
      );
      err.statusCode = 409;
      throw err;
    }

    if (await ensureDb()) {
      const conflict = await Appointment.findOne({
        trainerId,
        $or: [{ scheduledDate }, { date: scheduledDate }],
        $and: [{ $or: [{ scheduledTime }, { startTime: scheduledTime }] }],
        status: { $ne: "CANCELLED" },
      }).lean();

      if (conflict) {
        if (
          traineeId &&
          conflict.traineeId === traineeId &&
          razorpayOrderId &&
          conflict.razorpayOrderId === razorpayOrderId
        ) {
          return { idempotentExisting: { ...conflict, id: conflict.id || conflict._id?.toString() } };
        }
        const err = new Error(
          `Slot already booked: ${trainer.name} is already booked on ${scheduledDate} at ${scheduledTime}. Please choose another green available slot.`
        );
        err.statusCode = 409;
        throw err;
      }
    } else {
      const db = loadDb();
      const conflict = (db.appointments || []).find(
        (a) =>
          a.trainerId === trainerId &&
          (a.scheduledDate === scheduledDate || a.date === scheduledDate) &&
          (a.scheduledTime === scheduledTime || a.startTime === scheduledTime) &&
          a.status !== "CANCELLED"
      );
      if (conflict) {
        if (
          traineeId &&
          conflict.traineeId === traineeId &&
          razorpayOrderId &&
          conflict.razorpayOrderId === razorpayOrderId
        ) {
          return { idempotentExisting: conflict };
        }
        const err = new Error(
          `Slot already booked: ${trainer.name} is already booked on ${scheduledDate} at ${scheduledTime}. Please choose another green available slot.`
        );
        err.statusCode = 409;
        throw err;
      }
    }

    return { available: true };
  },

  async createBooking(bookingData) {
    const traineeId = bookingData.traineeId;
    const trainerId = bookingData.trainerId || bookingData.coachId;
    const scheduledDate = bookingData.scheduledDate || bookingData.date;
    const scheduledTime = bookingData.scheduledTime || bookingData.startTime || "10:00 AM";
    const trainingMode = bookingData.trainingMode || "ONLINE";
    const packageId = bookingData.packageId || null;
    const gymLocationId = bookingData.gymLocationId || null;
    const notes = bookingData.notes || bookingData.clientNotes || "";
    const amount = Number(bookingData.amount) || 0;

    // Enforce coach slot availability & double-booking prevention (same trainer, date, time)
    const slotCheck = await this.assertSlotAvailable({
      trainerId,
      scheduledDate,
      scheduledTime,
      traineeId,
      razorpayOrderId: bookingData.razorpayOrderId || null,
    });
    if (slotCheck?.idempotentExisting) {
      return slotCheck.idempotentExisting;
    }

    // Session package credit reservation
    let sessionCreditStatus = "NONE";
    let purchaseId = null;
    if (packageId) {
      const activePackage = await this.getTraineeActivePackage(traineeId);
      if (!activePackage || activePackage.remainingCredits <= 0) {
        throw new Error("No remaining session credits available. Please purchase a session package.");
      }
      purchaseId = activePackage.id;
      await this.reserveSessionCredit({ traineeId, purchaseId, packageId });
      sessionCreditStatus = "RESERVED";
    }

    // Meeting link for online sessions
    let meetingLink = "";
    if (trainingMode === "ONLINE" || trainingMode === "BOTH") {
      const meetCode = `fit-${Math.random().toString(36).substring(2, 5)}-${Math.random().toString(36).substring(2, 5)}`;
      meetingLink = `https://meet.google.com/${meetCode}`;
    }

    // Physical gym location for offline sessions
    let offlineGym = null;
    if (trainingMode === "OFFLINE" && gymLocationId) {
      const gym = await this.getGymLocationById(gymLocationId);
      if (gym) {
        offlineGym = {
          gymId: gym.id,
          name: gym.name,
          address: gym.address,
          city: gym.city,
        };
      }
    }

    const trainee = await this.findUserById(traineeId);
    const trainer = await this.findUserById(trainerId);
    const selectedPlan = bookingData.workoutPlanId
      ? await this.getWorkoutPlanById(bookingData.workoutPlanId)
      : null;

    const totalDays =
      Number(bookingData.totalDays) || Number(selectedPlan?.sessionCount) || 15;
    const completedDays = Number(bookingData.completedDays) || 0;
    const remainingDays = Math.max(0, totalDays - completedDays);

    const appointmentId = `apt-${Date.now()}`;
    const newAppointment = {
      id: appointmentId,
      traineeId,
      traineeName: trainee?.name || "Trainee",
      trainerId,
      trainerName: trainer?.name || "Coach",
      workoutPlanId: bookingData.workoutPlanId || null,
      packageId,
      purchaseId,
      scheduledDate,
      date: scheduledDate,
      scheduledTime,
      startTime: scheduledTime,
      endTime: bookingData.endTime || "08:00 AM",
      totalDays,
      completedDays,
      remainingDays,
      dayLogs: [],
      trainingMode,
      sessionType: bookingData.sessionType || (selectedPlan ? "PACKAGE_SESSION" : trainingMode) || "ONLINE",
      status: bookingData.status || "CONFIRMED",
      amount,
      meetingLink,
      gymLocationId,
      offlineGym,
      sessionCreditStatus,
      checkIn: { isCheckedIn: false, checkInTime: null, method: "MANUAL" },
      attendanceRecord: { status: "PENDING", markedBy: null, markedAt: null },
      notes,
      clientNotes: notes,
      razorpayOrderId: bookingData.razorpayOrderId || null,
      razorpayPaymentId: bookingData.razorpayPaymentId || null,
      planTitle: selectedPlan
        ? `${selectedPlan.title} (${totalDays}-Session Program)`
        : `${trainingMode === "ONLINE" ? "Online Video" : "Offline Gym"} Coaching (${totalDays}-Day Program)`,
      createdAt: new Date(),
    };

    if (await ensureDb()) {
      await Appointment.create(newAppointment);

      // Auto-link trainer if trainee does not yet have an assigned coach so all 3 portals stay synchronized
      if (trainee && !trainee.assignedTrainerId) {
        await User.updateOne(
          idFilter(traineeId),
          { $set: { assignedTrainerId: trainerId, approvalStatus: "APPROVED" } }
        );
        try {
          await PlatformData.create({
            id: `assign-${Date.now()}`,
            type: "TRAINER_ASSIGNMENT",
            traineeId,
            trainerId,
            assignedBy: "auto-booking",
            status: "ACTIVE",
            assignedAt: new Date(),
          });
        } catch (err) {}
      }

      // Record payment in 'payments' collection if amount > 0
      if (amount > 0 && bookingData.razorpayPaymentId) {
        const platformFee = Math.round(amount * 0.15);
        const trainerPayout = amount - platformFee;
        await Payment.create({
          id: `pay-${Date.now()}`,
          userId: traineeId,
          userName: trainee?.name || "Trainee",
          userEmail: trainee?.email || "",
          trainerId,
          trainerName: trainer?.name || "Coach",
          appointmentId,
          amount,
          currency: "INR",
          paymentMethod: "RAZORPAY_UPI",
          status: "SUCCESS",
          razorpayOrderId: bookingData.razorpayOrderId || "",
          razorpayPaymentId: bookingData.razorpayPaymentId || "",
          receiptNumber: `rcpt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          platformFee,
          trainerPayout,
          platformCutAmount: platformFee,
          trainerEarningsAmount: trainerPayout,
          itemType: "CONSULTATION",
          description: `1-on-1 Consultation Session with ${trainer?.name || "Coach"}`,
          createdAt: new Date(),
        });
      }
    }
    const db = loadDb();
    if (!db.appointments) db.appointments = [];
    db.appointments.push(newAppointment);
    const memTrainee = (db.users || []).find((u) => u.id === traineeId);
    if (memTrainee && !memTrainee.assignedTrainerId) {
      memTrainee.assignedTrainerId = trainerId;
    }
    saveDb(db);

    // Notify Trainer
    await this.createNotification({
      recipientId: trainerId,
      senderId: traineeId,
      senderName: trainee?.name || "Trainee",
      category: "APPOINTMENT",
      title: "New Appointment Booked",
      message: `${trainee?.name || "A trainee"} booked a ${trainingMode} session on ${scheduledDate} at ${scheduledTime}.`,
      link: "/trainer/schedule",
    });

    return newAppointment;
  },

  async logSessionDayProgress({ bookingId, trainerId, daysDelta = 1, notes = "" }) {
    const booking = await this.getBookingById(bookingId);
    if (!booking) throw new Error("Appointment not found");
    if (booking.status === "CANCELLED") {
      throw new Error("Cannot log progress on a cancelled session.");
    }

    const totalDays = Number(booking.totalDays) || 15;
    const prevCompleted = Number(booking.completedDays) || 0;
    const nextCompleted = Math.min(totalDays, Math.max(0, prevCompleted + (Number(daysDelta) || 1)));
    const remainingDays = Math.max(0, totalDays - nextCompleted);
    const nextStatus = nextCompleted >= totalDays ? "COMPLETED" : booking.status;

    const logEntry = {
      dayNumber: nextCompleted,
      completedAt: new Date(),
      markedBy: trainerId || booking.trainerId,
      notes: notes || `Completed Day ${nextCompleted} of ${totalDays}`,
    };

    if (await ensureDb()) {
      await Appointment.updateOne(idFilter(bookingId), {
        $set: {
          totalDays,
          completedDays: nextCompleted,
          remainingDays,
          status: nextStatus,
          attendanceRecord: {
            status: "PRESENT",
            markedBy: trainerId || booking.trainerId,
            markedAt: new Date(),
            notes: logEntry.notes,
          },
        },
        $push: { dayLogs: logEntry },
      });
    }

    const db = loadDb();
    const b = (db.appointments || []).find((a) => a.id === bookingId);
    if (b) {
      b.totalDays = totalDays;
      b.completedDays = nextCompleted;
      b.remainingDays = remainingDays;
      b.status = nextStatus;
      saveDb(db);
    }

    const stats = calculateSessionCancellationRefund({
      amount: booking.amount || 0,
      totalDays,
      completedDays: nextCompleted,
      status: nextStatus,
    });

    await this.createNotification({
      recipientId: booking.traineeId,
      senderId: trainerId || booking.trainerId,
      senderName: booking.trainerName || "Coach",
      category: "APPOINTMENT",
      title: `Session Day ${nextCompleted}/${totalDays} Completed`,
      message: `You completed ${nextCompleted} of ${totalDays} days (${stats.completionPercent}%). ${remainingDays} session days still available.`,
      link: "/trainee/bookings",
    });

    return {
      success: true,
      bookingId,
      ...stats,
      status: nextStatus,
    };
  },

  async cancelBooking({ bookingId, traineeId = null, reason = "Trainee requested cancellation", cancelledBy = "trainee" }) {
    const booking = await this.getBookingById(bookingId);
    if (!booking) throw new Error("Appointment not found");
    if (traineeId && booking.traineeId !== traineeId && cancelledBy === "trainee") {
      throw new Error("Unauthorized to cancel another trainee's session.");
    }
    if (booking.status === "CANCELLED") throw new Error("Appointment is already cancelled.");

    const totalDays = Number(booking.totalDays) || 15;
    const completedDays = Number(booking.completedDays) || 0;
    const refundStats = calculateSessionCancellationRefund({
      amount: booking.amount || 0,
      totalDays,
      completedDays,
      status: booking.status,
    });

    if (refundStats.isFullyCompleted) {
      throw new Error("Completed appointments cannot be cancelled.");
    }

    if (!refundStats.isCancellable) {
      throw new Error(
        `Cancellation blocked: ${refundStats.completionPercent}% (${refundStats.completedDays}/${refundStats.totalDays} days) of this session is already completed. Cancellation with refund is only permitted before 50% completion.`
      );
    }

    let creditReleased = false;
    if (booking.sessionCreditStatus === "RESERVED" && booking.packageId) {
      await this.releaseSessionCredit({
        traineeId: booking.traineeId,
        purchaseId: booking.purchaseId,
        appointmentId: booking.id,
        reason: `Appointment cancelled: ${reason}`,
      });
      creditReleased = true;
    }

    const cancellationDetails = {
      cancelledBy,
      reason,
      cancelledAt: new Date(),
      creditReleased,
      refundProcessed: refundStats.refundAmount > 0,
      refundAmount: refundStats.refundAmount,
      usedDeduction: refundStats.usedDeduction,
      completedDaysAtCancel: refundStats.completedDays,
      totalDaysAtCancel: refundStats.totalDays,
      completionPercentAtCancel: refundStats.completionPercent,
    };

    const update = {
      status: "CANCELLED",
      sessionCreditStatus: creditReleased ? "RELEASED" : booking.sessionCreditStatus,
      cancellation: cancellationDetails,
      cancellationDetails,
    };

    if (await ensureDb()) {
      await Appointment.updateOne(idFilter(bookingId), { $set: update });

      // Record prorated refund entry in 'payments' collection
      if (refundStats.refundAmount > 0) {
        const trainee = await this.findUserById(booking.traineeId);
        const trainer = await this.findUserById(booking.trainerId);
        await Payment.create({
          id: `pay-ref-${Date.now()}`,
          userId: booking.traineeId,
          userName: trainee?.name || booking.traineeName || "Trainee",
          userEmail: trainee?.email || "",
          trainerId: booking.trainerId,
          trainerName: trainer?.name || booking.trainerName || "Coach",
          appointmentId: booking.id,
          amount: refundStats.refundAmount,
          currency: "INR",
          type: "REFUND",
          status: "REFUNDED",
          paymentMethod: "RAZORPAY_REFUND",
          receiptNumber: `rfnd_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          itemType: "REFUND",
          description: `Mid-session refund (${refundStats.remainingDays}/${refundStats.totalDays} unused days • ${refundStats.completionPercent}% completed)`,
          refundDetails: {
            refundId: `rfnd_${Date.now()}`,
            amount: refundStats.refundAmount,
            reason,
            processedAt: new Date(),
          },
          createdAt: new Date(),
        });
      }
    }
    const db = loadDb();
    const b = (db.appointments || []).find((a) => a.id === bookingId);
    if (b) {
      Object.assign(b, update);
      saveDb(db);
    }

    // Notify Trainee with exact refund amount
    await this.createNotification({
      recipientId: booking.traineeId,
      senderId: "system",
      senderName: "FitPulse Refunds",
      category: "PAYMENT",
      title: `Session Cancelled • ₹${refundStats.refundAmount.toLocaleString("en-IN")} Refund`,
      message: `Cancelled after ${refundStats.completedDays}/${refundStats.totalDays} days (${refundStats.completionPercent}%). Prorated refund of ₹${refundStats.refundAmount.toLocaleString("en-IN")} initiated.`,
      link: "/trainee/payments",
    });

    // Notify Trainer
    await this.createNotification({
      recipientId: booking.trainerId,
      senderId: booking.traineeId,
      senderName: booking.traineeName || "Trainee",
      category: "APPOINTMENT",
      title: "Session Cancelled Mid-Program",
      message: `Session on ${booking.scheduledDate} (${refundStats.completedDays}/${refundStats.totalDays} days completed) was cancelled. Reason: ${reason}`,
      link: "/trainer/dashboard",
    });

    return {
      success: true,
      bookingId,
      creditReleased,
      ...refundStats,
    };
  },

  async rescheduleBooking({ bookingId, newDate, newTime, rescheduledBy = "trainee", reason = "" }) {
    const booking = await this.getBookingById(bookingId);
    if (!booking) throw new Error("Appointment not found");

    // Check slot availability for new date/time
    if (await ensureDb()) {
      const conflict = await Appointment.findOne({
        trainerId: booking.trainerId,
        scheduledDate: newDate,
        scheduledTime: newTime,
        status: { $in: ["CONFIRMED", "SCHEDULED"] },
        id: { $ne: bookingId },
      });
      if (conflict) {
        throw new Error(`The slot on ${newDate} at ${newTime} is already booked.`);
      }
    }

    const historyEntry = {
      previousDate: booking.scheduledDate,
      previousTime: booking.scheduledTime,
      rescheduledAt: new Date(),
      rescheduledBy,
      reason,
    };

    const update = {
      scheduledDate: newDate,
      scheduledTime: newTime,
      $push: { rescheduleHistory: historyEntry },
    };

    if (await ensureDb()) {
      await Appointment.updateOne(idFilter(bookingId), update);
    }
    const db = loadDb();
    const b = db.appointments.find((a) => a.id === bookingId);
    if (b) {
      b.scheduledDate = newDate;
      b.scheduledTime = newTime;
      if (!b.rescheduleHistory) b.rescheduleHistory = [];
      b.rescheduleHistory.push(historyEntry);
      saveDb(db);
    }

    return { success: true, bookingId, newDate, newTime };
  },

  async completeBooking({ appointmentId, attendanceStatus = "PRESENT", notes = "" }) {
    const booking = await this.getBookingById(appointmentId);
    if (!booking) throw new Error("Appointment not found");

    let creditDeducted = false;
    // Atomically deduct session credit if reserved
    if (attendanceStatus === "PRESENT" && booking.sessionCreditStatus === "RESERVED" && booking.packageId) {
      await this.deductSessionCredit({
        traineeId: booking.traineeId,
        purchaseId: booking.purchaseId,
        appointmentId: booking.id,
        reason: "Session completed with coach",
      });
      creditDeducted = true;
    }

    const update = {
      status: "COMPLETED",
      sessionCreditStatus: creditDeducted ? "DEDUCTED" : booking.sessionCreditStatus,
      attendanceRecord: {
        status: attendanceStatus,
        markedBy: booking.trainerId,
        markedAt: new Date(),
        notes,
      },
    };

    if (await ensureDb()) {
      await Appointment.updateOne(idFilter(appointmentId), { $set: update });
    }
    const db = loadDb();
    const b = db.appointments.find((a) => a.id === appointmentId);
    if (b) {
      Object.assign(b, update);
      saveDb(db);
    }

    // Check remaining balance and warn if running low
    const balance = await this.getTraineeActivePackage(booking.traineeId);
    if (balance && balance.remainingCredits <= 2) {
      await this.createNotification({
        recipientId: booking.traineeId,
        senderId: "system",
        senderName: "FitPulse Package Alert",
        category: "PACKAGE",
        title: "Session Credits Running Low",
        message: `You have ${balance.remainingCredits} remaining sessions left in your package. Renew now to stay on track.`,
        link: "/#packages",
      });
    }

    return { success: true, appointmentId, creditDeducted, remainingCredits: balance?.remainingCredits };
  },

  // ATTENDANCE OPERATIONS
  async getAttendance(filters = {}) {
    if (typeof filters === "string") {
      filters = { traineeId: filters };
    }
    const { traineeId, trainerId, status } = filters;
    let records = [];

    if (await ensureDb()) {
      const query = {};
      if (traineeId) query.traineeId = traineeId;
      if (trainerId) query.trainerId = trainerId;
      const apts = await Appointment.find(query).sort({ scheduledDate: -1, createdAt: -1 }).lean();

      const userIds = [...new Set(apts.flatMap((a) => [a.traineeId, a.trainerId]).filter(Boolean))];
      const users = await User.find({ id: { $in: userIds } }).lean();
      const userMap = new Map(users.map((u) => [u.id, u]));

      records = apts.map((apt) => {
        const trainee = userMap.get(apt.traineeId);
        const trainer = userMap.get(apt.trainerId);
        const attRecord = apt.attendanceRecord || {};
        const attStatus =
          attRecord.status ||
          (apt.status === "COMPLETED"
            ? "PRESENT"
            : apt.status === "CANCELLED"
            ? "ABSENT"
            : "PENDING");

        return {
          id: apt.id || apt._id?.toString(),
          appointmentId: apt.id || apt._id?.toString(),
          bookingId: apt.id || apt._id?.toString(),
          traineeId: apt.traineeId,
          trainerId: apt.trainerId,
          date: apt.scheduledDate || apt.createdAt,
          scheduledDate: apt.scheduledDate,
          scheduledTime: apt.scheduledTime,
          status: attStatus,
          notes: attRecord.notes || "",
          markedBy: attRecord.markedBy,
          markedAt: attRecord.markedAt,
          checkInMethod: attRecord.checkInMethod || apt.checkIn?.method || "MANUAL",
          trainingMode: apt.trainingMode,
          traineeName: trainee?.name || "Trainee",
          trainerName: trainer?.name || "Coach",
        };
      });
    } else {
      const db = loadDb();
      let apts = db.appointments || [];
      if (traineeId) apts = apts.filter((a) => a.traineeId === traineeId);
      if (trainerId) apts = apts.filter((a) => a.trainerId === trainerId);

      records = apts.map((apt) => {
        const trainee = (db.users || []).find((u) => u.id === apt.traineeId);
        const trainer = (db.users || []).find((u) => u.id === apt.trainerId);
        const attRecord = apt.attendanceRecord || {};
        const attStatus =
          attRecord.status ||
          (apt.status === "COMPLETED" ? "PRESENT" : "PENDING");

        return {
          id: apt.id,
          appointmentId: apt.id,
          bookingId: apt.id,
          traineeId: apt.traineeId,
          trainerId: apt.trainerId,
          date: apt.scheduledDate || apt.createdAt,
          scheduledDate: apt.scheduledDate,
          scheduledTime: apt.scheduledTime,
          status: attStatus,
          notes: attRecord.notes || "",
          markedBy: attRecord.markedBy,
          markedAt: attRecord.markedAt,
          checkInMethod: attRecord.checkInMethod || "MANUAL",
          trainingMode: apt.trainingMode,
          traineeName: trainee?.name || "Trainee",
          trainerName: trainer?.name || "Coach",
        };
      });
    }

    if (status) {
      records = records.filter((r) => r.status === status);
    }
    return records;
  },

  async markAttendance({
    appointmentId,
    bookingId,
    traineeId,
    trainerId,
    date,
    status = "PRESENT",
    markedBy,
    notes = "",
    checkInMethod = "MANUAL",
  }) {
    const aptId = appointmentId || bookingId;
    let apt = null;

    if (aptId) {
      apt = await this.getBookingById(aptId);
    } else if (traineeId && trainerId) {
      const bookings = await this.getBookings({ traineeId, trainerId });
      apt = bookings[0] || null;
    }

    const attendanceRecord = {
      status,
      markedBy: markedBy || trainerId || "system",
      markedAt: new Date(),
      checkInMethod,
      notes,
    };

    if (apt) {
      const totalDays = Number(apt.totalDays) || 15;
      const prevCompleted = Number(apt.completedDays) || 0;
      const nextCompleted =
        status === "PRESENT" ? Math.min(totalDays, prevCompleted + 1) : prevCompleted;
      const remainingDays = Math.max(0, totalDays - nextCompleted);
      const isFullyCompleted = nextCompleted >= totalDays;

      const existingLogs = Array.isArray(apt.dayLogs) ? apt.dayLogs : [];
      const nextLogs =
        status === "PRESENT"
          ? [
              ...existingLogs,
              {
                dayNumber: nextCompleted,
                completedAt: new Date(),
                markedBy: markedBy || trainerId || apt.trainerId,
                notes: notes || `Attendance PRESENT (Day ${nextCompleted}/${totalDays})`,
              },
            ]
          : existingLogs;

      const update = {
        attendanceRecord,
        totalDays,
        completedDays: nextCompleted,
        remainingDays,
        dayLogs: nextLogs,
        status: isFullyCompleted ? "COMPLETED" : apt.status === "CANCELLED" ? "CANCELLED" : "CONFIRMED",
      };

      if (await ensureDb()) {
        await Appointment.updateOne(idFilter(apt.id), { $set: update });
      }
      const db = loadDb();
      const found = (db.appointments || []).find((a) => a.id === apt.id);
      if (found) {
        Object.assign(found, update);
        saveDb(db);
      }

      // If marked present and credit was reserved, deduct the credit atomically
      if (status === "PRESENT" && apt.sessionCreditStatus === "RESERVED" && apt.packageId) {
        await this.deductSessionCredit({
          traineeId: apt.traineeId,
          appointmentId: apt.id,
          reason: `Attendance verified (${checkInMethod})`,
        });
      }

      return { ...apt, ...update };
    }

    // If no existing appointment was matched, create a completed appointment record
    const createdApt = await this.createBooking({
      traineeId,
      trainerId: trainerId || "usr-trainer-1",
      scheduledDate: date ? new Date(date).toISOString().split("T")[0] : new Date().toISOString().split("T")[0],
      scheduledTime: "10:00 AM",
      trainingMode: "OFFLINE",
      status: status === "PRESENT" ? "COMPLETED" : "CONFIRMED",
    });

    if (await ensureDb()) {
      await Appointment.updateOne(idFilter(createdApt.id), { $set: { attendanceRecord } });
    }
    return { ...createdApt, attendanceRecord };
  },

  async updateMeetingLink({ appointmentId, meetingLink }) {
    if (await ensureDb()) {
      await Appointment.updateOne(idFilter(appointmentId), { $set: { meetingLink } });
    }
    const db = loadDb();
    const apt = db.appointments.find((a) => a.id === appointmentId);
    if (apt) {
      apt.meetingLink = meetingLink;
      saveDb(db);
    }
    if (apt) {
      await this.createNotification({
        recipientId: apt.traineeId,
        senderId: apt.trainerId,
        senderName: "Coach",
        category: "BOOKING",
        title: "Session Link Updated",
        message: "Your coach provided or updated the Google Meet video session link.",
        link: meetingLink,
      });
    }
    return { success: true, appointmentId, meetingLink };
  },

  // =========================================================================
  // 3. TRAINING & SESSION PACKAGES ('training' collection)
  // =========================================================================

  async getSessionPackages() {
    if (await ensureDb()) {
      const pkgs = await Training.find({ type: "SESSION_PACKAGE", isActive: true }).lean();
      if (pkgs.length) return pkgs.map((p) => ({ ...p, id: p.id || p._id?.toString() }));
    }
    return [
      {
        id: "pkg-bronze-1",
        title: "FitPulse Bronze Starter",
        sessionCount: 5,
        priceINR: 4999,
        validityDays: 30,
        description: "5 personal coaching sessions with personalized workout routines.",
      },
      {
        id: "pkg-silver-2",
        title: "FitPulse Silver Transformation",
        sessionCount: 12,
        priceINR: 9999,
        validityDays: 60,
        description: "12 personal coaching sessions with complete diet chart and weekly analytics.",
      },
      {
        id: "pkg-gold-3",
        title: "FitPulse Gold Elite Transformation",
        sessionCount: 24,
        priceINR: 17999,
        validityDays: 90,
        description: "24 personal coaching sessions with 1-on-1 private chat, diet charts and daily progress tracking.",
      },
    ];
  },

  async createSessionPackage(pkgData) {
    const newDoc = {
      id: `pkg-${Date.now()}`,
      type: "SESSION_PACKAGE",
      title: pkgData.title,
      description: pkgData.description,
      sessionCount: Number(pkgData.sessionCount),
      priceINR: Number(pkgData.priceINR),
      validityDays: Number(pkgData.validityDays) || 30,
      isActive: true,
      features: pkgData.features || [],
      createdAt: new Date(),
    };
    if (await ensureDb()) {
      await Training.create(newDoc);
    }
    return newDoc;
  },

  async getTraineeActivePackage(traineeId) {
    if (await ensureDb()) {
      const active = await Training.findOne({
        type: "PACKAGE_PURCHASE",
        traineeId,
        status: "ACTIVE",
        remainingCredits: { $gt: 0 },
      }).sort({ createdAt: -1 }).lean();
      if (active) return { ...active, id: active.id || active._id?.toString() };
    }
    return {
      id: "purch-demo",
      traineeId,
      packageTitle: "FitPulse Silver Transformation",
      totalPurchasedCredits: 12,
      completedCredits: 2,
      reservedCredits: 1,
      remainingCredits: 9,
      status: "ACTIVE",
      expiresAt: new Date(Date.now() + 86400000 * 45).toISOString(),
    };
  },

  async activatePackagePurchase({ traineeId, packageId, paymentId, pricePaidINR }) {
    const packages = await this.getSessionPackages();
    const pkg = packages.find((p) => p.id === packageId) || packages[0];
    const purchaseId = `purch-${Date.now()}`;
    const validityDays = pkg.validityDays || 60;
    const expiresAt = new Date(Date.now() + 86400000 * validityDays);

    const purchaseDoc = {
      id: purchaseId,
      type: "PACKAGE_PURCHASE",
      traineeId,
      packageId: pkg.id,
      packageTitle: pkg.title,
      paymentId,
      pricePaidINR: pricePaidINR || pkg.priceINR,
      totalPurchasedCredits: pkg.sessionCount,
      completedCredits: 0,
      reservedCredits: 0,
      remainingCredits: pkg.sessionCount,
      status: "ACTIVE",
      expiresAt,
      createdAt: new Date(),
    };

    if (await ensureDb()) {
      await Training.create(purchaseDoc);

      await Training.create({
        type: "SESSION_TRANSACTION",
        traineeId,
        purchaseId,
        action: "PURCHASED",
        creditDelta: pkg.sessionCount,
        balanceAfter: pkg.sessionCount,
        reason: `Purchased '${pkg.title}' (${pkg.sessionCount} Sessions)`,
        createdAt: new Date(),
      });
    }

    await this.createNotification({
      recipientId: traineeId,
      senderId: "system",
      senderName: "FitPulse Membership",
      category: "PACKAGE",
      title: "Session Package Activated",
      message: `Your ${pkg.title} (${pkg.sessionCount} sessions) is now active! Start scheduling your sessions.`,
      link: "/trainee/trainers",
    });

    return purchaseDoc;
  },

  async reserveSessionCredit({ traineeId, purchaseId, packageId }) {
    if (await ensureDb()) {
      const pkg = await Training.findOne({ type: "PACKAGE_PURCHASE", traineeId, status: "ACTIVE" });
      if (pkg && pkg.remainingCredits > 0) {
        pkg.remainingCredits -= 1;
        pkg.reservedCredits += 1;
        await pkg.save();

        await Training.create({
          type: "SESSION_TRANSACTION",
          traineeId,
          purchaseId: pkg.id,
          action: "RESERVED",
          creditDelta: -1,
          balanceAfter: pkg.remainingCredits,
          reason: "Session booked (Credit Reserved)",
          createdAt: new Date(),
        });
        return { success: true, remaining: pkg.remainingCredits };
      }
    }
    return { success: true };
  },

  async releaseSessionCredit({ traineeId, purchaseId, appointmentId, reason }) {
    if (await ensureDb()) {
      const pkg = await Training.findOne({ type: "PACKAGE_PURCHASE", traineeId, status: "ACTIVE" });
      if (pkg) {
        pkg.remainingCredits += 1;
        pkg.reservedCredits = Math.max(0, pkg.reservedCredits - 1);
        await pkg.save();

        await Training.create({
          type: "SESSION_TRANSACTION",
          traineeId,
          purchaseId: pkg.id,
          appointmentId,
          action: "RELEASED",
          creditDelta: +1,
          balanceAfter: pkg.remainingCredits,
          reason: reason || "Appointment cancelled (Credit Released)",
          createdAt: new Date(),
        });
        return { success: true, remaining: pkg.remainingCredits };
      }
    }
    return { success: true };
  },

  async deductSessionCredit({ traineeId, purchaseId, appointmentId, reason }) {
    if (await ensureDb()) {
      const pkg = await Training.findOne({ type: "PACKAGE_PURCHASE", traineeId, status: "ACTIVE" });
      if (pkg) {
        pkg.reservedCredits = Math.max(0, pkg.reservedCredits - 1);
        pkg.completedCredits += 1;
        if (pkg.remainingCredits <= 0 && pkg.reservedCredits <= 0) {
          pkg.status = "COMPLETED";
        }
        await pkg.save();

        await Training.create({
          type: "SESSION_TRANSACTION",
          traineeId,
          purchaseId: pkg.id,
          appointmentId,
          action: "DEDUCTED",
          creditDelta: 0,
          balanceAfter: pkg.remainingCredits,
          reason: reason || "Session completed with coach",
          createdAt: new Date(),
        });
        return { success: true, remaining: pkg.remainingCredits };
      }
    }
    return { success: true };
  },

  async getSessionTransactions(traineeId) {
    if (await ensureDb()) {
      const txs = await Training.find({ type: "SESSION_TRANSACTION", traineeId }).sort({ createdAt: -1 }).lean();
      return txs.map((t) => ({ ...t, id: t.id || t._id?.toString() }));
    }
    return [];
  },

  // WORKOUT PLANS
  async getWorkoutPlans(filters = {}) {
    if (await ensureDb()) {
      const query = { type: "WORKOUT_PLAN" };
      if (filters.activeOnly) query.isActive = { $ne: false };
      if (filters.forTraineeId) {
        query.$or = [
          { traineeId: null },
          { traineeId: "" },
          { traineeId: { $exists: false } },
          { traineeId: filters.forTraineeId },
        ];
      } else if (filters.traineeId) {
        query.traineeId = filters.traineeId;
      }
      if (filters.trainerId) query.trainerId = filters.trainerId;
      const plans = await Training.find(query).sort({ createdAt: -1 }).lean();
      return plans.map((p) => ({
        ...p,
        id: p.id || p._id?.toString(),
        benefits:
          p.benefits?.length
            ? p.benefits
            : p.exercises?.length
            ? p.exercises.map((e) => e.name)
            : ["Personalized 1-on-1 Coaching", "Custom Diet Chart", "Weekly Progress Tracking"],
        price: p.price || p.priceINR || 4999,
        durationWeeks: p.durationWeeks || 4,
        sessionCount: p.sessionCount || 12,
      }));
    }
    return [];
  },

  async getWorkoutPlanById(planId) {
    if (!planId) return null;
    if (await ensureDb()) {
      const isOid = mongoose.isValidObjectId(planId);
      const query = {
        type: "WORKOUT_PLAN",
        ...(isOid ? { $or: [{ id: planId }, { _id: planId }] } : { id: planId }),
      };
      const plan = await Training.findOne(query).lean();
      if (plan) return { ...plan, id: plan.id || plan._id?.toString() };
    }
    const db = loadDb();
    return (db.workoutPlans || []).find((p) => p.id === planId) || null;
  },

  async createWorkoutPlan(planData) {
    const parsedBenefits = Array.isArray(planData.benefits)
      ? planData.benefits.filter(Boolean)
      : typeof planData.benefits === "string"
        ? planData.benefits.split(",").map((s) => s.trim()).filter(Boolean)
        : [];
    const priceValue = Number(planData.price || planData.priceINR) || 4999;

    const newDoc = {
      id: `plan-${Date.now()}`,
      type: "WORKOUT_PLAN",
      trainerId: planData.trainerId || "system",
      traineeId: planData.traineeId || null,
      title: planData.title,
      category: planData.category || "General Fitness",
      description: planData.description || "",
      durationWeeks: Number(planData.durationWeeks) || 4,
      sessionCount: Number(planData.sessionCount) || 12,
      price: priceValue,
      priceINR: priceValue,
      benefits: parsedBenefits.length
        ? parsedBenefits
        : ["Personalized 1-on-1 Coaching", "Custom Diet Chart", "Weekly Progress Tracking"],
      difficulty: planData.difficulty || "Intermediate",
      scheduleDays: planData.scheduleDays || ["Monday", "Wednesday", "Friday"],
      isActive: true,
      exercises: planData.exercises || [],
      createdAt: new Date(),
    };
    if (await ensureDb()) {
      await Training.create(newDoc);
    }
    // Notify Trainee
    if (planData.traineeId) {
      await this.createNotification({
        recipientId: planData.traineeId,
        senderId: planData.trainerId,
        senderName: "Coach",
        category: "WORKOUT",
        title: "New Workout Plan Assigned",
        message: `Your coach assigned a new workout routine: '${planData.title}'.`,
        link: "/trainee/workouts",
      });
    }
    return newDoc;
  },

  // DIET CHARTS
  async getDietCharts(filters = {}) {
    if (await ensureDb()) {
      const query = { type: "DIET_CHART" };
      if (filters.traineeId) query.traineeId = filters.traineeId;
      if (filters.trainerId) query.trainerId = filters.trainerId;
      const charts = await Training.find(query).sort({ createdAt: -1 }).lean();

      const userIds = [...new Set(charts.flatMap((c) => [c.traineeId, c.trainerId]).filter(Boolean))];
      const oidMatches = userIds.filter((id) => mongoose.isValidObjectId(id));
      const users = await User.find(
        oidMatches.length ? { $or: [{ id: { $in: userIds } }, { _id: { $in: oidMatches } }] } : { id: { $in: userIds } }
      ).lean();
      const userMap = new Map();
      users.forEach((u) => {
        if (u.id) userMap.set(u.id, u);
        if (u._id) userMap.set(u._id.toString(), u);
      });

      return charts.map((d) => ({
        ...d,
        id: d.id || d._id?.toString(),
        dailyCalories: d.dailyCalories || d.targetCalories || 2200,
        targetCalories: d.targetCalories || d.dailyCalories || 2200,
        targetProtein: d.targetProtein || d.macros?.proteinGrams || 140,
        targetCarbs: d.targetCarbs || d.macros?.carbsGrams || 220,
        targetFats: d.targetFats || d.macros?.fatsGrams || 60,
        waterIntakeLiters: d.waterIntakeLiters || 3.5,
        instructions: d.instructions || d.notes || "",
        trainerName: d.trainerName || userMap.get(d.trainerId)?.name || "Coach",
        traineeName: d.traineeName || userMap.get(d.traineeId)?.name || "Trainee",
      }));
    }
    return [];
  },

  async createDietChart(chartData) {
    const calories = Number(chartData.dailyCalories || chartData.targetCalories) || 2200;
    const protein = Number(chartData.targetProtein || chartData.macros?.proteinGrams) || 140;
    const carbs = Number(chartData.targetCarbs || chartData.macros?.carbsGrams) || 220;
    const fats = Number(chartData.targetFats || chartData.macros?.fatsGrams) || 60;
    const trainer = await this.findUserById(chartData.trainerId);
    const trainee = await this.findUserById(chartData.traineeId);

    const newDoc = {
      id: `diet-${Date.now()}`,
      type: "DIET_CHART",
      trainerId: chartData.trainerId,
      trainerName: trainer?.name || "Coach",
      traineeId: chartData.traineeId,
      traineeName: trainee?.name || "Trainee",
      title: chartData.title,
      dailyCalories: calories,
      targetCalories: calories,
      targetProtein: protein,
      targetCarbs: carbs,
      targetFats: fats,
      waterIntakeLiters: Number(chartData.waterIntakeLiters) || 3.5,
      macros: chartData.macros || { proteinGrams: protein, carbsGrams: carbs, fatsGrams: fats },
      dietaryPreference: chartData.dietaryPreference || "VEGETARIAN",
      meals: chartData.meals || [],
      instructions: chartData.instructions || chartData.notes || "",
      notes: chartData.notes || chartData.instructions || "",
      createdAt: new Date(),
    };
    if (await ensureDb()) {
      await Training.create(newDoc);
    }
    // Notify Trainee
    if (chartData.traineeId) {
      await this.createNotification({
        recipientId: chartData.traineeId,
        senderId: chartData.trainerId,
        senderName: trainer?.name || "Coach",
        category: "DIET",
        title: "Personalized Diet Chart Ready",
        message: `Coach prepared your nutrition blueprint (${calories} kcal).`,
        link: "/trainee/diet",
      });
    }
    return newDoc;
  },

  // WORKOUT TASKS
  async getWorkoutTasks(filters = {}) {
    if (await ensureDb()) {
      const query = { type: "WORKOUT_TASK" };
      if (filters.traineeId) query.traineeId = filters.traineeId;
      if (filters.trainerId) query.trainerId = filters.trainerId;
      const tasks = await Training.find(query).sort({ deadline: 1, createdAt: -1 }).lean();

      const userIds = [...new Set(tasks.flatMap((t) => [t.traineeId, t.trainerId]).filter(Boolean))];
      const oidMatches = userIds.filter((id) => mongoose.isValidObjectId(id));
      const users = await User.find(
        oidMatches.length ? { $or: [{ id: { $in: userIds } }, { _id: { $in: oidMatches } }] } : { id: { $in: userIds } }
      ).lean();
      const userMap = new Map();
      users.forEach((u) => {
        if (u.id) userMap.set(u.id, u);
        if (u._id) userMap.set(u._id.toString(), u);
      });

      return tasks.map((t) => ({
        ...t,
        id: t.id || t._id?.toString(),
        dayOfWeek: t.dayOfWeek || "Monday",
        exercises: t.exercises || [],
        trainerName: t.trainerName || userMap.get(t.trainerId)?.name || "Coach",
        traineeName: t.traineeName || userMap.get(t.traineeId)?.name || "Trainee",
      }));
    }
    return [];
  },

  async createWorkoutTask(taskData) {
    const trainer = await this.findUserById(taskData.trainerId);
    const trainee = await this.findUserById(taskData.traineeId);
    const newDoc = {
      id: `task-${Date.now()}`,
      type: "WORKOUT_TASK",
      trainerId: taskData.trainerId,
      trainerName: trainer?.name || "Coach",
      traineeId: taskData.traineeId,
      traineeName: trainee?.name || "Trainee",
      title: taskData.title,
      description: taskData.description || "",
      dayOfWeek: taskData.dayOfWeek || "Monday",
      exercises: taskData.exercises || [],
      deadline: taskData.deadline ? new Date(taskData.deadline) : new Date(Date.now() + 86400000 * 2),
      status: "PENDING",
      completed: false,
      createdAt: new Date(),
    };
    if (await ensureDb()) {
      await Training.create(newDoc);
    }
    if (taskData.traineeId) {
      await this.createNotification({
        recipientId: taskData.traineeId,
        senderId: taskData.trainerId,
        senderName: trainer?.name || "Coach",
        category: "WORKOUT",
        title: "New Workout Assigned",
        message: `Coach assigned '${taskData.title}' for ${newDoc.dayOfWeek}.`,
        link: "/trainee/workouts",
      });
    }
    return newDoc;
  },

  async updateWorkoutTaskStatus(taskId, status) {
    const update = {
      status,
      completed: status === "COMPLETED",
      completedAt: status === "COMPLETED" ? new Date() : null,
    };
    if (await ensureDb()) {
      await Training.updateOne({ id: taskId }, { $set: update });
    }
    return { success: true };
  },

  async toggleWorkoutTask(taskId, userId) {
    let task = null;
    if (await ensureDb()) {
      const isOid = mongoose.isValidObjectId(taskId);
      const query = {
        type: "WORKOUT_TASK",
        ...(isOid ? { $or: [{ id: taskId }, { _id: taskId }] } : { id: taskId }),
      };
      task = await Training.findOne(query);
      if (task) {
        task.completed = !task.completed;
        task.status = task.completed ? "COMPLETED" : "PENDING";
        task.completedAt = task.completed ? new Date() : null;
        await task.save();
        return task.toObject();
      }
    }
    const db = loadDb();
    task = (db.workoutTasks || []).find((t) => t.id === taskId);
    if (task) {
      task.completed = !task.completed;
      task.status = task.completed ? "COMPLETED" : "PENDING";
      task.completedAt = task.completed ? new Date().toISOString() : null;
      saveDb(db);
    }
    return task || { id: taskId, completed: true, status: "COMPLETED" };
  },

  // PROGRESS LOGS
  async getProgressLogs(traineeId) {
    if (await ensureDb()) {
      const logs = await Training.find({ type: "PROGRESS_LOG", traineeId }).sort({ loggedAt: 1 }).lean();
      return logs.map((l) => ({
        ...l,
        id: l.id || l._id?.toString(),
        date: l.date || l.loggedAt || l.createdAt,
      }));
    }
    return [];
  },

  async getFitnessProgress(traineeId) {
    return this.getProgressLogs(traineeId);
  },

  async createProgressLog(logData) {
    const loggedAt = new Date(logData.date || Date.now());
    const newDoc = {
      type: "PROGRESS_LOG",
      traineeId: logData.traineeId,
      weightKg: Number(logData.weightKg) || null,
      waistCm: Number(logData.waistCm) || null,
      bodyFatPercent: Number(logData.bodyFatPercent) || null,
      workoutCompletionRate: Number(logData.workoutCompletionRate) || null,
      notes: logData.notes || "",
      loggedAt,
      date: loggedAt,
      createdAt: new Date(),
    };
    if (await ensureDb()) {
      await Training.create(newDoc);
      if (logData.weightKg) {
        await User.updateOne({ id: logData.traineeId }, { currentWeightKg: logData.weightKg });
      }
    }
    return newDoc;
  },

  async addFitnessProgress(data) {
    return this.createProgressLog(data);
  },

  // =========================================================================
  // 4. PAYMENTS & FINANCES ('payments' collection)
  // =========================================================================

  async getPayments(filters = {}) {
    if (await ensureDb()) {
      const query = {};
      if (filters.userId) query.userId = filters.userId;
      if (filters.trainerId) query.trainerId = filters.trainerId;
      if (filters.status) query.status = filters.status;
      const payments = await Payment.find(query).sort({ createdAt: -1 }).lean();

      const userIds = [...new Set(payments.flatMap((p) => [p.userId, p.trainerId]).filter(Boolean))];
      const oidMatches = userIds.filter((id) => mongoose.isValidObjectId(id));
      const users = await User.find(
        oidMatches.length ? { $or: [{ id: { $in: userIds } }, { _id: { $in: oidMatches } }] } : { id: { $in: userIds } }
      ).lean();
      const userMap = new Map();
      users.forEach((u) => {
        if (u.id) userMap.set(u.id, u);
        if (u._id) userMap.set(u._id.toString(), u);
      });

      return payments.map((p) => {
        const trainee = userMap.get(p.userId);
        const trainer = userMap.get(p.trainerId);
        return {
          ...p,
          id: p.id || p._id?.toString(),
          userName: p.userName || trainee?.name || "Trainee",
          traineeName: p.userName || trainee?.name || "Trainee",
          userEmail: p.userEmail || trainee?.email || "",
          trainerName: p.trainerName || trainer?.name || "Coach",
          itemTitle: p.itemTitle || p.description || "Fitness Coaching Service",
        };
      });
    }
    return [];
  },

  async createPayment(paymentData) {
    const amount = Number(paymentData.amount) || 0;
    const platformFee = Math.round(amount * 0.15);
    const trainerPayout = amount - platformFee;
    const trainee = await this.findUserById(paymentData.userId);
    const trainer = paymentData.trainerId ? await this.findUserById(paymentData.trainerId) : null;

    const newDoc = {
      id: `pay-${Date.now()}`,
      userId: paymentData.userId,
      userName: paymentData.userName || trainee?.name || "Trainee",
      userEmail: paymentData.userEmail || trainee?.email || "",
      trainerId: paymentData.trainerId,
      trainerName: paymentData.trainerName || trainer?.name || "Coach",
      amount,
      currency: "INR",
      paymentMethod: paymentData.paymentMethod || "RAZORPAY_UPI",
      status: paymentData.status || "SUCCESS",
      razorpayOrderId: paymentData.razorpayOrderId || "",
      razorpayPaymentId: paymentData.razorpayPaymentId || "",
      razorpaySignature: paymentData.razorpaySignature || "",
      receiptNumber: paymentData.receiptNumber || `rcpt_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      platformFee,
      trainerPayout,
      platformCutAmount: platformFee,
      trainerEarningsAmount: trainerPayout,
      itemType: paymentData.itemType || "SESSION_PACKAGE",
      description: paymentData.description || "Fitness Training Service",
      createdAt: new Date(),
    };
    if (await ensureDb()) {
      await Payment.create(newDoc);
    }
    return newDoc;
  },

  async updateTrainerSchedule({ trainerId, hourlyRate, availableSlots }) {
    const cleanRate = Math.max(200, Number(hourlyRate) || 2000);
    const cleanSlots = Array.isArray(availableSlots) ? availableSlots.filter(Boolean) : [];
    const update = {
      hourlyRate: cleanRate,
      ...(cleanSlots.length ? { availableSlots: cleanSlots } : {}),
    };

    if (await ensureDb()) {
      await User.updateOne(
        { role: "trainer", ...idFilter(trainerId) },
        { $set: update }
      );
    } else {
      const db = loadDb();
      const idx = (db.users || []).findIndex((u) => u.id === trainerId && u.role === "trainer");
      if (idx >= 0) {
        db.users[idx] = { ...db.users[idx], ...update };
        saveDb(db);
      }
    }

    return { success: true, hourlyRate: cleanRate, availableSlots: cleanSlots };
  },

  async getPlatformSettings() {
    const defaults = {
      commissionPercent: 15,
      cancellationHours: 12,
      supportPhone: "+91 98200 11223",
      supportEmail: "support@fitpulse.in",
    };

    if (await ensureDb()) {
      const docs = await PlatformData.find({ type: "SETTING" }).lean();
      if (docs.length) {
        const result = { ...defaults };
        for (const doc of docs) {
          if (doc.settingKey && doc.settingKey in result) {
            result[doc.settingKey] = doc.settingValue;
          }
        }
        return result;
      }
    } else {
      const db = loadDb();
      if (db.settings) return { ...defaults, ...db.settings };
    }
    return defaults;
  },

  async updatePlatformSettings(settingsInput) {
    const clean = {
      commissionPercent: Math.min(50, Math.max(0, Number(settingsInput.commissionPercent) || 15)),
      cancellationHours: Math.max(1, Number(settingsInput.cancellationHours) || 12),
      supportPhone: String(settingsInput.supportPhone || "+91 98200 11223").trim(),
      supportEmail: String(settingsInput.supportEmail || "support@fitpulse.in").trim(),
    };

    if (await ensureDb()) {
      for (const [settingKey, settingValue] of Object.entries(clean)) {
        await PlatformData.findOneAndUpdate(
          { type: "SETTING", settingKey },
          {
            $set: {
              id: `setting-${settingKey}`,
              type: "SETTING",
              settingKey,
              settingValue,
            },
          },
          { upsert: true, new: true }
        );
      }
    } else {
      const db = loadDb();
      db.settings = clean;
      saveDb(db);
    }

    return { success: true, settings: clean };
  },

  async getTrainerEarnings(trainerId) {
    const [payments, settings] = await Promise.all([
      this.getPayments({ trainerId, status: "SUCCESS" }),
      this.getPlatformSettings(),
    ]);
    const commissionRate = (Number(settings.commissionPercent) || 15) / 100;
    const trainerShareRate = 1 - commissionRate;

    const grossRevenue = payments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const platformCut = Math.round(grossRevenue * commissionRate);
    const netEarnings = grossRevenue - platformCut;
    const monthlyRevenue = buildMonthlyRevenueSeries(payments, trainerShareRate);

    return {
      grossRevenue,
      netEarnings,
      platformCut,
      totalEarnings: netEarnings,
      completedSessionsCount: payments.length,
      monthlyRevenue,
      history: payments,
      recentTransactions: payments.map((p) => ({
        ...p,
        traineeName: p.traineeName || p.userName || "Trainee",
        netShare: Math.round((Number(p.amount) || 0) * trainerShareRate),
      })),
    };
  },

  // =========================================================================
  // 5. PLATFORM DATA (NOTIFICATIONS, CHAT, GYMS) ('platform_data' collection)
  // =========================================================================

  // GYM LOCATIONS FOR OFFLINE SESSIONS
  async getGymLocations() {
    if (await ensureDb()) {
      const gyms = await PlatformData.find({ type: "GYM_LOCATION", isActive: true }).lean();
      if (gyms.length) return gyms.map((g) => ({ ...g, id: g.id || g._id?.toString() }));
    }
    return [
      {
        id: "gym-mumbai-01",
        name: "FitPulse Elite Club – Bandra West",
        address: "Plot 42, Linking Road, Bandra West",
        city: "Mumbai",
        state: "Maharashtra",
        pincode: "400050",
        phone: "+91 22 2640 1122",
        facilities: ["Olympic Barbells", "Steam & Sauna", "Recovery Zone", "Bio-Mechanic Machines"],
      },
      {
        id: "gym-bangalore-01",
        name: "FitPulse Strength Arena – Koramangala",
        address: "100 Feet Road, 4th Block, Koramangala",
        city: "Bengaluru",
        state: "Karnataka",
        pincode: "560034",
        phone: "+91 80 4120 3344",
        facilities: ["Powerlifting Platforms", "CrossFit Rig", "Nutrition Bar"],
      },
    ];
  },

  async getGymLocationById(id) {
    const gyms = await this.getGymLocations();
    return gyms.find((g) => g.id === id) || gyms[0];
  },

  async createGymLocation(gymData) {
    const newDoc = {
      id: `gym-${Date.now()}`,
      type: "GYM_LOCATION",
      name: gymData.name,
      address: gymData.address,
      city: gymData.city,
      state: gymData.state || "Maharashtra",
      pincode: gymData.pincode || "400001",
      phone: gymData.phone || "",
      facilities: gymData.facilities || [],
      isActive: true,
      createdAt: new Date(),
    };
    if (await ensureDb()) {
      await PlatformData.create(newDoc);
    }
    return newDoc;
  },

  // NOTIFICATIONS
  async getNotifications(userId) {
    if (await ensureDb()) {
      const notifs = await PlatformData.find({ type: "NOTIFICATION", recipientId: userId })
        .sort({ createdAt: -1 })
        .limit(25)
        .lean();
      return notifs.map((n) => ({ ...n, id: n.id || n._id?.toString() }));
    }
    return [];
  },

  async createNotification(notifData) {
    const categoryMap = {
      BOOKING: "APPOINTMENT",
      PACKAGE: "SESSION_CREDIT",
      ADMIN: "SYSTEM",
      GENERAL: "SYSTEM",
      TRAINER_ASSIGNMENT: "ASSIGNMENT",
    };
    const validCategories = [
      "REGISTRATION",
      "APPROVAL",
      "ASSIGNMENT",
      "WORKOUT",
      "DIET",
      "APPOINTMENT",
      "PAYMENT",
      "SESSION_CREDIT",
      "MESSAGE",
      "SYSTEM",
    ];
    const rawCat = String(notifData.category || "SYSTEM").toUpperCase();
    const safeCategory =
      categoryMap[rawCat] || (validCategories.includes(rawCat) ? rawCat : "SYSTEM");

    const newDoc = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type: "NOTIFICATION",
      recipientId: notifData.recipientId,
      senderId: notifData.senderId || "system",
      senderName: notifData.senderName || "FitPulse System",
      category: safeCategory,
      title: notifData.title,
      message: notifData.message,
      link: notifData.link || "",
      isRead: false,
      createdAt: new Date(),
    };
    if (await ensureDb()) {
      try {
        await PlatformData.create(newDoc);
      } catch (err) {
        console.warn("Notification log warning:", err.message);
      }
    }
    return newDoc;
  },

  async markNotificationAsRead(notifId) {
    if (await ensureDb()) {
      await PlatformData.updateOne(idFilter(notifId), { $set: { isRead: true } });
    }
    return { success: true };
  },

  async markNotificationRead(notifId) {
    return this.markNotificationAsRead(notifId);
  },

  async markAllNotificationsAsRead(userId) {
    if (await ensureDb()) {
      await PlatformData.updateMany({ type: "NOTIFICATION", recipientId: userId }, { $set: { isRead: true } });
    }
    return { success: true };
  },

  // TRAINER UPDATES & ANNOUNCEMENTS TO TRAINEES
  async sendTrainerUpdate({ trainerId, traineeId = "ALL", title, message }) {
    const trainer = await this.findUserById(trainerId);
    if (!trainer) throw new Error("Trainer not found");

    let recipients = [];
    if (traineeId === "ALL") {
      const myTrainees = await this.getTrainees(trainerId);
      recipients = myTrainees.map((t) => t.id || t.userId).filter(Boolean);
    } else {
      const allowed = await this.canUsersChat(trainerId, traineeId);
      if (!allowed) {
        throw new Error("You can only send coaching updates to your assigned or booked trainees.");
      }
      recipients = [traineeId];
    }

    const createdNotifs = [];
    for (const rId of recipients) {
      const notif = await this.createNotification({
        recipientId: rId,
        senderId: trainerId,
        senderName: `Coach ${trainer.name}`,
        category: "SYSTEM",
        title: title || `Coaching Update from ${trainer.name}`,
        message,
        link: "/trainee/messages",
      });
      createdNotifs.push(notif);
    }
    return { count: createdNotifs.length, notifications: createdNotifs };
  },

  // 1-ON-1 CHAT AUTHORIZATION (STRICT: ONLY BETWEEN TRAINEE & THEIR ASSIGNED/BOOKED TRAINER)
  async getAuthorizedChatContacts(userId) {
    const user = await this.findUserById(userId);
    if (!user) return [];

    if (user.role === "trainer") {
      const trainees = await this.getTrainees(user.id);
      return trainees.map((t) => ({
        id: t.id || t.userId,
        name: t.name,
        email: t.email,
        avatar: t.avatar,
        role: "trainee",
        subtitle: `${t.fitnessGoal || "Fitness Member"} • ${t.weightKg || 70}kg → ${t.targetWeightKg || 65}kg`,
      }));
    }

    if (user.role === "trainee") {
      const trainerIds = new Set();
      if (user.assignedTrainerId) trainerIds.add(user.assignedTrainerId);
      const bookings = await this.getBookings({ traineeId: user.id });
      bookings
        .filter((b) => b.status !== "CANCELLED" && b.trainerId)
        .forEach((b) => trainerIds.add(b.trainerId));

      const contacts = [];
      for (const tId of trainerIds) {
        const trainer = await this.findUserById(tId);
        if (trainer) {
          contacts.push({
            id: trainer.id,
            name: trainer.name,
            email: trainer.email,
            avatar: trainer.avatar,
            role: "trainer",
            subtitle: trainer.headline || (trainer.specializations || []).join(", ") || "Certified Coach",
          });
        }
      }
      return contacts;
    }

    // Admin can reach trainers/trainees
    const allUsers = await this.getAllUsers();
    return allUsers
      .filter((u) => u.id !== userId)
      .map((u) => ({ id: u.id, name: u.name, email: u.email, avatar: u.avatar, role: u.role, subtitle: u.role }));
  },

  async canUsersChat(userId1, userId2) {
    if (!userId1 || !userId2 || userId1 === userId2) return false;
    const contacts = await this.getAuthorizedChatContacts(userId1);
    return contacts.some((c) => c.id === userId2);
  },

  // 1-ON-1 MESSAGES
  async getMessages({ userId1, userId2 }) {
    if (!userId1 || !userId2) return [];
    const allowed = await this.canUsersChat(userId1, userId2);
    if (!allowed) return [];

    if (await ensureDb()) {
      const msgs = await PlatformData.find({
        type: "MESSAGE",
        $or: [
          { senderId: userId1, recipientId: userId2 },
          { senderId: userId2, recipientId: userId1 },
        ],
      })
        .sort({ sentAt: 1, createdAt: 1 })
        .lean();
      return msgs.map((m) => ({ ...m, id: m.id || m._id?.toString() }));
    }
    return [];
  },

  async sendMessage({ senderId, recipientId, text }) {
    if (!text?.trim()) throw new Error("Message cannot be empty.");
    const allowed = await this.canUsersChat(senderId, recipientId);
    if (!allowed) {
      throw new Error("Private chat is strictly limited to you and your assigned/booked trainer.");
    }

    const newMsg = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type: "MESSAGE",
      senderId,
      recipientId,
      text: text.trim(),
      isRead: false,
      sentAt: new Date(),
      createdAt: new Date(),
    };
    if (await ensureDb()) {
      await PlatformData.create(newMsg);
    }

    const sender = await this.findUserById(senderId);
    await this.createNotification({
      recipientId,
      senderId,
      senderName: sender?.name || "User",
      category: "MESSAGE",
      title: `New message from ${sender?.role === "trainer" ? "Coach " : ""}${sender?.name || "User"}`,
      message: text.length > 60 ? `${text.substring(0, 60)}...` : text,
      link: sender?.role === "trainer" ? "/trainee/messages" : "/trainer/messages",
    });

    return newMsg;
  },

  // TRAINEE FEEDBACK & TRAINER REVIEWS ('platform_data' type: REVIEW)
  async getTrainerReviews({ trainerId = null, traineeId = null } = {}) {
    if (await ensureDb()) {
      const query = { type: "REVIEW" };
      if (trainerId) query.trainerId = trainerId;
      if (traineeId) query.traineeId = traineeId;
      const reviews = await PlatformData.find(query).sort({ createdAt: -1 }).lean();

      const userIds = [...new Set(reviews.flatMap((r) => [r.traineeId, r.trainerId]).filter(Boolean))];
      const oidMatches = userIds.filter((id) => mongoose.isValidObjectId(id));
      const users = await User.find(
        oidMatches.length ? { $or: [{ id: { $in: userIds } }, { _id: { $in: oidMatches } }] } : { id: { $in: userIds } }
      ).lean();
      const userMap = new Map();
      users.forEach((u) => {
        if (u.id) userMap.set(u.id, u);
        if (u._id) userMap.set(u._id.toString(), u);
      });

      return reviews.map((r) => ({
        ...r,
        id: r.id || r._id?.toString(),
        traineeName: userMap.get(r.traineeId)?.name || "Trainee",
        traineeAvatar: userMap.get(r.traineeId)?.avatar || "",
        trainerName: userMap.get(r.trainerId)?.name || "Coach",
      }));
    }
    return [];
  },

  async createTrainerReview({ traineeId, trainerId, rating, comment }) {
    const allowed = await this.canUsersChat(traineeId, trainerId);
    if (!allowed) {
      throw new Error("You can only give feedback to a trainer assigned to you or whom you have booked with.");
    }
    const cleanRating = Math.min(5, Math.max(1, Number(rating) || 5));
    const trainee = await this.findUserById(traineeId);
    const trainer = await this.findUserById(trainerId);

    const newReview = {
      id: `rev-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      type: "REVIEW",
      traineeId,
      trainerId,
      rating: cleanRating,
      comment: comment?.trim() || "",
      createdAt: new Date(),
    };

    if (await ensureDb()) {
      await PlatformData.create(newReview);

      // Recalculate trainer rating & reviewCount
      const allTrainerReviews = await PlatformData.find({ type: "REVIEW", trainerId }).lean();
      if (allTrainerReviews.length > 0) {
        const avg = allTrainerReviews.reduce((s, r) => s + (r.rating || 5), 0) / allTrainerReviews.length;
        await User.updateOne(idFilter(trainerId), {
          $set: {
            rating: parseFloat(avg.toFixed(1)),
            reviewCount: allTrainerReviews.length,
          },
        });
      }
    }

    await this.createNotification({
      recipientId: trainerId,
      senderId: traineeId,
      senderName: trainee?.name || "Trainee",
      category: "SYSTEM",
      title: `New ${cleanRating}★ Feedback from ${trainee?.name || "Trainee"}`,
      message: comment ? (comment.length > 70 ? `${comment.substring(0, 70)}...` : comment) : `Rated ${cleanRating}/5 stars.`,
      link: "/trainer/messages",
    });

    return {
      ...newReview,
      traineeName: trainee?.name || "Trainee",
      trainerName: trainer?.name || "Coach",
    };
  },

  // PLATFORM ANALYTICS & ADMIN STATS
  async getPlatformStats() {
    let totalTrainees = 0;
    let totalTrainers = 0;
    let pendingApproval = 0;
    let totalAppointments = 0;
    let completedAppointments = 0;
    let totalRevenue = 0;

    if (await ensureDb()) {
      totalTrainees = await User.countDocuments({ role: "trainee" });
      totalTrainers = await User.countDocuments({ role: "trainer" });
      pendingApproval = await User.countDocuments({ role: "trainee", approvalStatus: "PENDING" });
      totalAppointments = await Appointment.countDocuments({});
      completedAppointments = await Appointment.countDocuments({ status: "COMPLETED" });

      const revenueAgg = await Payment.aggregate([
        { $match: { status: "SUCCESS" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]);
      totalRevenue = revenueAgg[0]?.total || 0;
    } else {
      const db = loadDb();
      totalTrainees = (db.users || []).filter((u) => u.role === "trainee").length;
      totalTrainers = (db.users || []).filter((u) => u.role === "trainer").length;
    }

    return {
      totalTrainees,
      totalTrainers,
      pendingApproval,
      totalAppointments,
      completedAppointments,
      totalRevenue,
    };
  },

  async getAdminStats() {
    let totalTrainees = 0;
    let totalTrainers = 0;
    let verifiedTrainers = 0;
    let pendingTrainers = 0;
    let totalBookings = 0;
    let completedSessions = 0;
    let totalRevenue = 0;
    let monthlyRevenue = [];
    let recentUsers = [];
    let recentBookings = [];
    let recentPayments = [];

    const settings = await this.getPlatformSettings();
    const commissionRate = (Number(settings.commissionPercent) || 15) / 100;

    if (await ensureDb()) {
      totalTrainees = await User.countDocuments({ role: "trainee" });
      totalTrainers = await User.countDocuments({ role: "trainer" });
      verifiedTrainers = await User.countDocuments({ role: "trainer", isVerified: true });
      pendingTrainers = await User.countDocuments({ role: "trainer", verificationStatus: "PENDING" });
      totalBookings = await Appointment.countDocuments({});
      completedSessions = await Appointment.countDocuments({ status: "COMPLETED" });

      const successPayments = await Payment.find({ status: "SUCCESS" }).lean();
      totalRevenue = successPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      monthlyRevenue = buildMonthlyRevenueSeries(successPayments, 1);

      const rawUsers = await User.find({}).sort({ createdAt: -1 }).limit(6).lean();
      recentUsers = rawUsers.map((u) => ({ ...u, id: u.id || u._id?.toString() }));

      const rawApts = await Appointment.find({}).sort({ createdAt: -1 }).limit(6).lean();
      const userIds = [...new Set(rawApts.flatMap((a) => [a.traineeId, a.trainerId]).filter(Boolean))];
      const users = await User.find({ id: { $in: userIds } }).lean();
      const userMap = new Map(users.map((u) => [u.id, u]));

      recentBookings = rawApts.map((b) => ({
        ...b,
        id: b.id || b._id?.toString(),
        startTime: b.scheduledTime || b.startTime || "10:00 AM",
        traineeName: userMap.get(b.traineeId)?.name || "Trainee",
        trainerName: userMap.get(b.trainerId)?.name || "Trainer",
      }));

      const rawPayments = await Payment.find({}).sort({ createdAt: -1 }).limit(6).lean();
      const payUserIds = [...new Set(rawPayments.map((p) => p.userId).filter(Boolean))];
      const payUsers = await User.find({ id: { $in: payUserIds } }).lean();
      const payUserMap = new Map(payUsers.map((u) => [u.id, u]));

      recentPayments = rawPayments.map((p) => ({
        ...p,
        id: p.id || p._id?.toString(),
        userName: payUserMap.get(p.userId)?.name || "Trainee",
        userEmail: payUserMap.get(p.userId)?.email || "",
      }));
    } else {
      const db = loadDb();
      totalTrainees = (db.users || []).filter((u) => u.role === "trainee").length;
      totalTrainers = (db.users || []).filter((u) => u.role === "trainer").length;
      verifiedTrainers = (db.users || []).filter((u) => u.role === "trainer" && u.isVerified).length;
      pendingTrainers = (db.users || []).filter((u) => u.role === "trainer" && u.verificationStatus === "PENDING").length;
      totalBookings = (db.appointments || []).length;
      completedSessions = (db.appointments || []).filter((a) => a.status === "COMPLETED").length;
      const successPayments = (db.payments || []).filter((p) => p.status === "SUCCESS");
      totalRevenue = successPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      monthlyRevenue = buildMonthlyRevenueSeries(successPayments, 1);
      recentUsers = (db.users || []).slice(-6).reverse();
      recentBookings = (db.appointments || [])
        .slice(-6)
        .reverse()
        .map((b) => ({ ...b, startTime: b.scheduledTime || b.startTime || "10:00 AM" }));
      recentPayments = (db.payments || []).slice(-6).reverse();
    }

    const platformCommission = Math.round(totalRevenue * commissionRate);
    const trainerPayouts = totalRevenue - platformCommission;

    return {
      totalTrainees,
      totalTrainers,
      verifiedTrainers,
      pendingTrainers,
      totalBookings,
      completedSessions,
      totalRevenue,
      platformCommission,
      trainerPayouts,
      monthlyRevenue,
      recentUsers,
      recentBookings,
      recentPayments,
    };
  },
};

export default dbService;
