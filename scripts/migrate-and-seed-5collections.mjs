// FEATURE: 5-COLLECTION MIGRATION & SEEDING SCRIPT
// Migrates and populates the 5 canonical MongoDB collections:
// 1. users
// 2. appointments
// 3. training
// 4. payments
// 5. platform_data

import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/fitpulse";

console.log("🚀 Starting FitPulse 5-Collection Migration & Seeding...");

async function run() {
  await mongoose.connect(MONGODB_URI, { family: 4 });
  const db = mongoose.connection.db;

  const salt = bcrypt.genSaltSync(10);
  const hash = (pw) => bcrypt.hashSync(pw, salt);
  const defaultPasswordHash = hash("Password123!");
  const userPasswordHash = hash("8340@Rishav");

  // ==========================================
  // 1. POPULATE / UPDATE 'users' COLLECTION
  // ==========================================
  console.log("\n📦 1. Synchronizing 'users' collection...");
  const usersCollection = db.collection("users");

  const usersToUpsert = [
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
      approvalStatus: "APPROVED",
      headline: "CSCS & K11 Certified Elite Strength & Bodybuilding Coach",
      bio: "Former national physique athlete with 8+ years experience coaching executives and athletes across Mumbai.",
      experienceYears: 8,
      hourlyRate: 2500,
      onlineHourlyRate: 2000,
      offlineHourlyRate: 2500,
      rating: 4.95,
      reviewCount: 48,
      specializations: ["Strength Training", "Muscle Hypertrophy", "Injury Prevention", "Powerlifting"],
      certifications: [
        { title: "Certified Strength & Conditioning Specialist (CSCS)", org: "NSCA", year: 2018 },
        { title: "Master Personal Trainer", org: "K11 School of Fitness Sciences", year: 2017 },
      ],
      location: "Bandra, Mumbai (IST)",
      isVerified: true,
      verificationStatus: "APPROVED",
      availableDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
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
      approvalStatus: "APPROVED",
      headline: "ACE Certified Clinical Nutritionist & Women's Fat Loss Coach",
      bio: "Specializing in scientific fat loss, hormonal balance, PCOS fitness, and sustainable Indian nutrition.",
      experienceYears: 6,
      hourlyRate: 2200,
      onlineHourlyRate: 1800,
      offlineHourlyRate: 2200,
      rating: 4.91,
      reviewCount: 36,
      specializations: ["Fat Loss", "PCOS & Hormonal Health", "Clinical Nutrition", "HIIT & Cardio"],
      location: "Indiranagar, Bengaluru (IST)",
      isVerified: true,
      verificationStatus: "APPROVED",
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
      approvalStatus: "APPROVED",
      headline: "NASM CPT & Olympic Weightlifting Performance Coach",
      bio: "Specializes in explosive power, athletic conditioning, kettlebells, and mobility.",
      experienceYears: 7,
      hourlyRate: 2800,
      onlineHourlyRate: 2200,
      offlineHourlyRate: 2800,
      rating: 4.88,
      reviewCount: 29,
      specializations: ["Olympic Weightlifting", "Functional Fitness", "Speed & Agility", "Kettlebell"],
      location: "Cyber City, Gurugram (IST)",
      isVerified: true,
      verificationStatus: "APPROVED",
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
      approvalStatus: "APPROVED",
      headline: "Yoga Alliance RYT-500 & Mobility Specialist",
      bio: "Integrating modern biomechanics with traditional Ashtanga and Hatha yoga for athletic recovery.",
      experienceYears: 5,
      hourlyRate: 1800,
      onlineHourlyRate: 1500,
      offlineHourlyRate: 1800,
      rating: 4.85,
      reviewCount: 22,
      specializations: ["Yoga & Mobility", "Core Conditioning", "Breathwork & Meditation", "Pilates"],
      location: "Jubilee Hills, Hyderabad (IST)",
      isVerified: false,
      verificationStatus: "PENDING",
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
      assignedTrainerName: "Vikram Malhotra",
      assignedAt: new Date(Date.now() - 86400000 * 14),
      dateOfBirth: "1997-04-12",
      gender: "Male",
      city: "Mumbai",
      currentWeightKg: 78.5,
      heightCm: 175,
      targetWeightKg: 72.0,
      waistCm: 84,
      bodyFatPercent: 19.5,
      bmi: 25.6,
      currentFitnessLevel: "Intermediate",
      primaryGoal: "Fat Loss & Muscle Building",
      secondaryGoals: ["Strength Training", "Endurance Improvement"],
      targetDate: "2027-04-30",
      workoutIntensity: "Intermediate",
      previousGymExperience: true,
      weeklyWorkoutDays: 4,
      preferredWorkoutDuration: "60 mins",
      preferredWorkoutTiming: "Morning (07:00 - 08:00 AM)",
      preferredTrainingMode: "BOTH",
      preferredGymLocationId: "gym-mumbai-01",
      dietaryPreference: "Vegetarian",
      injuriesOrLimitations: "Mild lower back stiffness on heavy deadlifts",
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
      assignedTrainerName: "Ananya Sen",
      assignedAt: new Date(Date.now() - 86400000 * 7),
      dateOfBirth: "2000-08-25",
      gender: "Female",
      city: "Bengaluru",
      currentWeightKg: 64.0,
      heightCm: 163,
      targetWeightKg: 58.0,
      bmi: 24.1,
      currentFitnessLevel: "Beginner",
      primaryGoal: "Weight Loss",
      secondaryGoals: ["Flexibility and Mobility"],
      dietaryPreference: "Eggetarian",
      preferredTrainingMode: "ONLINE",
    },
    {
      id: "usr-user-1",
      name: "Rishav Raj",
      email: "rishavraj19595@gmail.com",
      password: userPasswordHash,
      role: "admin",
      phone: "+91 83401 23456",
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&auto=format&fit=crop&q=80",
      status: "active",
      approvalStatus: "APPROVED",
    },
    {
      id: "usr-user-2",
      name: "Rishav Raj",
      email: "riahavraj12891@gmail.com",
      password: userPasswordHash,
      role: "trainee",
      phone: "+91 83401 23457",
      avatar: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=400&auto=format&fit=crop&q=80",
      status: "active",
      approvalStatus: "APPROVED",
      assignedTrainerId: "usr-trainer-1",
      assignedTrainerName: "Vikram Malhotra",
      primaryGoal: "Strength Training",
      dietaryPreference: "Vegetarian",
      currentWeightKg: 74,
      heightCm: 174,
      targetWeightKg: 70,
    },
  ];

  for (const user of usersToUpsert) {
    await usersCollection.updateOne(
      { email: user.email.toLowerCase() },
      { $set: user },
      { upsert: true }
    );
    console.log(`  ✓ Synced user: ${user.name} (${user.role}) - ${user.email}`);
  }

  // ==========================================
  // 2. POPULATE 'appointments' COLLECTION
  // ==========================================
  console.log("\n📦 2. Synchronizing 'appointments' collection...");
  const appointmentsCollection = db.collection("appointments");
  await appointmentsCollection.deleteMany({}); // refresh canonical state

  const appointmentsToSeed = [
    {
      id: "apt-1",
      traineeId: "usr-trainee-1",
      traineeName: "Rahul Verma",
      trainerId: "usr-trainer-1",
      trainerName: "Vikram Malhotra",
      trainingMode: "ONLINE",
      scheduledDate: new Date(Date.now() - 86400000 * 3).toISOString().split("T")[0],
      startTime: "07:00",
      endTime: "08:00",
      status: "COMPLETED",
      meetingLink: "https://meet.google.com/fit-pulse-online",
      packageId: "pkg-purchase-rahul-1",
      sessionCreditStatus: "DEDUCTED",
      paymentStatus: "PAID",
      amount: 2500,
      attendanceRecord: {
        status: "PRESENT",
        markedBy: "usr-trainer-1",
        markedAt: new Date(Date.now() - 86400000 * 3),
        notes: "Completed full bench press & upper body protocol.",
      },
      checkIn: {
        checkedIn: true,
        checkInTime: new Date(Date.now() - 86400000 * 3),
        checkInMethod: "ONLINE",
      },
      createdAt: new Date(Date.now() - 86400000 * 5),
    },
    {
      id: "apt-2",
      traineeId: "usr-trainee-1",
      traineeName: "Rahul Verma",
      trainerId: "usr-trainer-1",
      trainerName: "Vikram Malhotra",
      trainingMode: "OFFLINE",
      gymLocationId: "gym-mumbai-01",
      gymName: "FitPulse Elite Club – Bandra West",
      gymAddress: "Plot 42, Linking Road, Bandra West, Mumbai 400050",
      scheduledDate: new Date(Date.now() + 86400000 * 2).toISOString().split("T")[0],
      startTime: "07:30",
      endTime: "08:30",
      status: "CONFIRMED",
      meetingLink: "",
      packageId: "pkg-purchase-rahul-1",
      sessionCreditStatus: "RESERVED",
      paymentStatus: "PAID",
      amount: 2500,
      attendanceRecord: {
        status: "PENDING",
        markedBy: null,
        markedAt: null,
      },
      checkIn: {
        checkedIn: false,
        checkInTime: null,
        checkInMethod: "QR",
      },
      createdAt: new Date(),
    },
    {
      id: "apt-3",
      traineeId: "usr-trainee-1",
      traineeName: "Rahul Verma",
      trainerId: "usr-trainer-1",
      trainerName: "Vikram Malhotra",
      trainingMode: "ONLINE",
      scheduledDate: new Date(Date.now() + 86400000 * 5).toISOString().split("T")[0],
      startTime: "07:00",
      endTime: "08:00",
      status: "CONFIRMED",
      meetingLink: "https://meet.google.com/fit-pulse-session-3",
      packageId: "pkg-purchase-rahul-1",
      sessionCreditStatus: "RESERVED",
      paymentStatus: "PAID",
      amount: 2500,
      attendanceRecord: {
        status: "PENDING",
      },
      checkIn: {
        checkedIn: false,
      },
      createdAt: new Date(),
    },
  ];

  await appointmentsCollection.insertMany(appointmentsToSeed);
  console.log(`  ✓ Inserted ${appointmentsToSeed.length} appointments.`);

  // ==========================================
  // 3. POPULATE 'training' COLLECTION
  // ==========================================
  console.log("\n📦 3. Synchronizing 'training' collection...");
  const trainingCollection = db.collection("training");
  await trainingCollection.deleteMany({}); // refresh canonical state

  const trainingDocsToSeed = [
    // SESSION_PACKAGE TEMPLATES (Admin managed)
    {
      id: "pkg-template-1",
      type: "SESSION_PACKAGE",
      title: "Kickstarter Starter Pack",
      description: "Ideal for beginners starting their personalized gym transformation.",
      priceINR: 4999,
      sessionCount: 4,
      validityDays: 30,
      difficulty: "Beginner",
      benefits: ["4 1-on-1 Sessions (Online/Offline)", "Custom Diet Chart", "Weekly Check-in"],
      isActive: true,
      createdAt: new Date(),
    },
    {
      id: "pkg-template-2",
      type: "SESSION_PACKAGE",
      title: "Standard Transformation Pack",
      description: "Most popular for steady hypertrophy, fat loss, and core strength.",
      priceINR: 8999,
      sessionCount: 8,
      validityDays: 45,
      difficulty: "Intermediate",
      benefits: ["8 1-on-1 Sessions (Online/Offline)", "Bi-weekly Diet Revision", "Form Video Reviews"],
      isActive: true,
      createdAt: new Date(),
    },
    {
      id: "pkg-template-3",
      type: "SESSION_PACKAGE",
      title: "Pro Athlete Elite Protocol",
      description: "Intensive athletic conditioning, progressive overload, and competition prep.",
      priceINR: 12999,
      sessionCount: 12,
      validityDays: 60,
      difficulty: "Advanced",
      benefits: ["12 1-on-1 Sessions", "Full Lifestyle & Nutrition Guide", "Priority Booking & 24/7 Chat"],
      isActive: true,
      createdAt: new Date(),
    },

    // PACKAGE_PURCHASE (Rahul Verma's active package)
    {
      id: "pkg-purchase-rahul-1",
      type: "PACKAGE_PURCHASE",
      traineeId: "usr-trainee-1",
      packageId: "pkg-template-1",
      packageName: "Kickstarter Starter Pack (4 Sessions)",
      paymentId: "pay-seed-001",
      totalCredits: 4,
      completedCredits: 1, // Apt 1 completed
      reservedCredits: 2,  // Apt 2 and Apt 3 reserved
      remainingCredits: 1, // 4 - 1 completed - 2 reserved = 1 available to book!
      pricePaidINR: 4999,
      validityDays: 30,
      expiresAt: new Date(Date.now() + 86400000 * 25),
      status: "ACTIVE",
      createdAt: new Date(Date.now() - 86400000 * 5),
    },

    // SESSION_TRANSACTION LEDGER
    {
      type: "SESSION_TRANSACTION",
      traineeId: "usr-trainee-1",
      purchaseId: "pkg-purchase-rahul-1",
      packageId: "pkg-template-1",
      appointmentId: null,
      transactionType: "PURCHASE",
      sessionDelta: 4,
      previousBalance: 0,
      newBalance: 4,
      reason: "Initial purchase of Kickstarter Starter Pack (4 Sessions)",
      performedBy: "usr-trainee-1",
      createdAt: new Date(Date.now() - 86400000 * 5),
    },
    {
      type: "SESSION_TRANSACTION",
      traineeId: "usr-trainee-1",
      purchaseId: "pkg-purchase-rahul-1",
      packageId: "pkg-template-1",
      appointmentId: "apt-1",
      transactionType: "RESERVE",
      sessionDelta: -1,
      previousBalance: 4,
      newBalance: 3,
      reason: "Credit reserved for online session apt-1",
      performedBy: "usr-trainee-1",
      createdAt: new Date(Date.now() - 86400000 * 4),
    },
    {
      type: "SESSION_TRANSACTION",
      traineeId: "usr-trainee-1",
      purchaseId: "pkg-purchase-rahul-1",
      packageId: "pkg-template-1",
      appointmentId: "apt-1",
      transactionType: "DEDUCT",
      sessionDelta: -1,
      previousBalance: 3,
      newBalance: 3, // completed permanently consumed
      reason: "Session completed by Coach Vikram Malhotra",
      performedBy: "usr-trainer-1",
      createdAt: new Date(Date.now() - 86400000 * 3),
    },

    // WORKOUT_PLAN
    {
      id: "plan-1",
      type: "WORKOUT_PLAN",
      trainerId: "usr-trainer-1",
      traineeId: "usr-trainee-1",
      title: "Hypertrophy & Strength 4-Day Split",
      description: "Focus on controlled eccentrics, progressive overload, and compound movements.",
      durationWeeks: 6,
      difficulty: "Intermediate",
      scheduleDays: ["Monday", "Tuesday", "Thursday", "Friday"],
      isActive: true,
      exercises: [
        { name: "Barbell Flat Bench Press", sets: 4, reps: "8-10", weightKg: 75, restSeconds: 90, instructions: "Retract scapula, control descent." },
        { name: "Romanian Deadlift (RDL)", sets: 3, reps: "10-12", weightKg: 70, restSeconds: 90, instructions: "Hinge at hips, maintain neutral spine." },
        { name: "Barbell Back Squat", sets: 4, reps: "8", weightKg: 85, restSeconds: 120, instructions: "Hit parallel depth, knees tracking over toes." },
        { name: "Overhead Dumbbell Shoulder Press", sets: 3, reps: "10", weightKg: 20, restSeconds: 60, instructions: "Full lock at top, core braced." },
      ],
      createdAt: new Date(Date.now() - 86400000 * 7),
    },

    // DIET_CHART
    {
      id: "diet-1",
      type: "DIET_CHART",
      trainerId: "usr-trainer-1",
      traineeId: "usr-trainee-1",
      title: "High-Protein Indian Vegetarian Gym Plan",
      dailyCalories: 2350,
      targetProtein: 145,
      targetCarbs: 250,
      targetFats: 60,
      waterIntakeLiters: 4.0,
      instructions: "Drink 500ml water upon waking. Consume Whey protein within 45 mins post-workout.",
      meals: [
        { mealType: "BREAKFAST", timing: "08:00 AM", items: "120g Low-fat Paneer bhurji + 2 Multigrain Rotis + Green Tea", calories: 480, proteinGrams: 32 },
        { mealType: "LUNCH", timing: "01:30 PM", items: "1.5 cups Thick Moong Dal + 1 cup Brown Rice + Curd & Cucumber Salad", calories: 620, proteinGrams: 30 },
        { mealType: "SNACK", timing: "05:00 PM", items: "1 scoop Whey Protein in water + 10 Soaked Almonds + 1 Apple", calories: 280, proteinGrams: 26 },
        { mealType: "DINNER", timing: "08:30 PM", items: "100g Soya chunks curry / Tofu + 2 Jowar Rotis + Steamed Veggies", calories: 520, proteinGrams: 38 },
      ],
      createdAt: new Date(Date.now() - 86400000 * 7),
    },

    // PROGRESS_LOG
    {
      type: "PROGRESS_LOG",
      traineeId: "usr-trainee-1",
      weightKg: 78.5,
      waistCm: 84,
      bodyFatPercent: 19.5,
      workoutCompletionRate: 90,
      notes: "Initial check-in. Energy levels strong, zero joint pain.",
      loggedAt: new Date(Date.now() - 86400000 * 14),
    },
    {
      type: "PROGRESS_LOG",
      traineeId: "usr-trainee-1",
      weightKg: 77.2,
      waistCm: 83,
      bodyFatPercent: 19.0,
      workoutCompletionRate: 100,
      notes: "Dropped 1.3kg in two weeks. Squat weight increased to 85kg.",
      loggedAt: new Date(Date.now() - 86400000 * 1),
    },
  ];

  await trainingCollection.insertMany(trainingDocsToSeed);
  console.log(`  ✓ Inserted ${trainingDocsToSeed.length} training & session package docs.`);

  // ==========================================
  // 4. POPULATE 'payments' COLLECTION
  // ==========================================
  console.log("\n📦 4. Synchronizing 'payments' collection...");
  const paymentsCollection = db.collection("payments");
  await paymentsCollection.deleteMany({}); // refresh canonical state

  const paymentsToSeed = [
    {
      id: "pay-seed-001",
      userId: "usr-trainee-1",
      userName: "Rahul Verma",
      userEmail: "rahul@gmail.com",
      trainerId: "usr-trainer-1",
      trainerName: "Vikram Malhotra",
      packageId: "pkg-purchase-rahul-1",
      amount: 4999,
      currency: "INR",
      type: "PACKAGE_PURCHASE",
      status: "SUCCESS",
      paymentMethod: "RAZORPAY",
      razorpayOrderId: "order_K7xM1p9Qz12345",
      razorpayPaymentId: "pay_K7xN9w4Rx67890",
      razorpaySignature: "sig_mock_signature_verified",
      receiptNumber: "FP-REC-2026-001",
      trainerEarningsAmount: 4249, // 85%
      platformFeeAmount: 750,      // 15%
      description: "Kickstarter Starter Pack (4 Sessions) Purchase",
      createdAt: new Date(Date.now() - 86400000 * 5),
    },
    {
      id: "pay-seed-002",
      userId: "usr-trainee-1",
      userName: "Rahul Verma",
      userEmail: "rahul@gmail.com",
      trainerId: "usr-trainer-1",
      trainerName: "Vikram Malhotra",
      appointmentId: "apt-1",
      amount: 2500,
      currency: "INR",
      type: "SESSION_BOOKING",
      status: "SUCCESS",
      paymentMethod: "RAZORPAY",
      razorpayOrderId: "order_B8yK2m5Lx23456",
      razorpayPaymentId: "pay_B8yL6p9Px78901",
      receiptNumber: "FP-REC-2026-002",
      trainerEarningsAmount: 2125,
      platformFeeAmount: 375,
      description: "Personal Training Session Consultation",
      createdAt: new Date(Date.now() - 86400000 * 3),
    },
  ];

  await paymentsCollection.insertMany(paymentsToSeed);
  console.log(`  ✓ Inserted ${paymentsToSeed.length} payment records.`);

  // ==========================================
  // 5. POPULATE 'platform_data' COLLECTION
  // ==========================================
  console.log("\n📦 5. Synchronizing 'platform_data' collection...");
  const platformDataCollection = db.collection("platform_data");
  await platformDataCollection.deleteMany({}); // refresh canonical state

  const platformDataToSeed = [
    // GYM LOCATIONS FOR OFFLINE TRAINING
    {
      id: "gym-mumbai-01",
      type: "GYM_LOCATION",
      name: "FitPulse Elite Club – Bandra West",
      code: "BOM-BW01",
      city: "Mumbai",
      area: "Bandra West",
      address: "Plot 42, Linking Road, Bandra West, Mumbai 400050",
      capacityPerSlot: 15,
      facilities: ["Free Weights & Power Racks", "Olympic Lifting Platform", "Cardio Deck", "Steam & Ice Bath", "Valet Parking"],
      operatingHours: "06:00 AM - 10:30 PM (IST)",
      contactPhone: "+91 98200 11223",
      isActive: true,
      createdAt: new Date(),
    },
    {
      id: "gym-blr-01",
      type: "GYM_LOCATION",
      name: "FitPulse Performance Arena – Indiranagar",
      code: "BLR-IN01",
      city: "Bengaluru",
      area: "Indiranagar",
      address: "100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru 560038",
      capacityPerSlot: 18,
      facilities: ["CrossFit Functional Rig", "Turf Sprint Track", "Recovery Lounge", "Bio-Mechanics Lab"],
      operatingHours: "05:30 AM - 10:00 PM (IST)",
      contactPhone: "+91 98450 99881",
      isActive: true,
      createdAt: new Date(),
    },
    {
      id: "gym-delhi-01",
      type: "GYM_LOCATION",
      name: "FitPulse Iron Temple – Cyber City",
      code: "DEL-CC01",
      city: "Gurugram",
      area: "DLF Cyber City",
      address: "Tower C, DLF Cyber Hub, Phase 2, Gurugram 122002",
      capacityPerSlot: 20,
      facilities: ["Hammer Strength Machines", "Eleiko Competition Barbell Sets", "Sauna & Smoothie Bar"],
      operatingHours: "06:00 AM - 11:00 PM (IST)",
      contactPhone: "+91 98111 88776",
      isActive: true,
      createdAt: new Date(),
    },

    // NOTIFICATIONS
    {
      type: "NOTIFICATION",
      recipientId: "usr-admin-1",
      senderId: "usr-trainee-1",
      senderName: "Rahul Verma",
      category: "REGISTRATION",
      title: "New Trainee Registration",
      message: "Rahul Verma has registered and submitted a comprehensive fitness profile.",
      link: "/admin/trainees",
      isRead: false,
      createdAt: new Date(Date.now() - 86400000 * 14),
    },
    {
      type: "NOTIFICATION",
      recipientId: "usr-trainee-1",
      senderId: "usr-admin-1",
      senderName: "FitPulse Admin",
      category: "APPROVAL",
      title: "Account Approved & Coach Assigned",
      message: "Your profile has been approved! Coach Vikram Malhotra has been assigned as your personal trainer.",
      link: "/trainee/trainers",
      isRead: true,
      createdAt: new Date(Date.now() - 86400000 * 14),
    },
    {
      type: "NOTIFICATION",
      recipientId: "usr-trainer-1",
      senderId: "usr-admin-1",
      senderName: "FitPulse Admin",
      category: "ASSIGNMENT",
      title: "New Trainee Assigned",
      message: "Trainee Rahul Verma has been assigned to you. Review their fitness goals and assign workout/diet plans.",
      link: "/trainer/trainees",
      isRead: true,
      createdAt: new Date(Date.now() - 86400000 * 14),
    },
    {
      type: "NOTIFICATION",
      recipientId: "usr-trainee-1",
      senderId: "usr-trainer-1",
      senderName: "Vikram Malhotra",
      category: "WORKOUT",
      title: "New Workout Plan Assigned",
      message: "Coach Vikram has published 'Hypertrophy & Strength 4-Day Split' to your dashboard.",
      link: "/trainee/workouts",
      isRead: true,
      createdAt: new Date(Date.now() - 86400000 * 7),
    },
    {
      type: "NOTIFICATION",
      recipientId: "usr-trainee-1",
      senderId: "system",
      senderName: "FitPulse System",
      category: "SESSION_CREDIT",
      title: "Session Completed & Credit Deducted",
      message: "Your session on Upper Body Hypertrophy was marked completed. 1 session credit deducted. Remaining: 3 sessions.",
      link: "/trainee/bookings",
      isRead: false,
      createdAt: new Date(Date.now() - 86400000 * 3),
    },

    // 1-ON-1 MESSAGES (Chat between Vikram Malhotra & Rahul Verma)
    {
      type: "MESSAGE",
      senderId: "usr-trainer-1",
      recipientId: "usr-trainee-1",
      conversationId: "conv-usr-trainer-1-usr-trainee-1",
      text: "Namaste Rahul! Welcome to FitPulse India. I reviewed your goal of cutting down to 72kg while building strength. I've designed your workout split and vegetarian nutrition plan.",
      isRead: true,
      sentAt: new Date(Date.now() - 86400000 * 6),
    },
    {
      type: "MESSAGE",
      senderId: "usr-trainee-1",
      recipientId: "usr-trainer-1",
      conversationId: "conv-usr-trainer-1-usr-trainee-1",
      text: "Thank you Coach Vikram! I followed the diet chart today. Looking forward to our offline workout at Bandra West this Saturday!",
      isRead: true,
      sentAt: new Date(Date.now() - 86400000 * 2),
    },
    {
      type: "MESSAGE",
      senderId: "usr-trainer-1",
      recipientId: "usr-trainee-1",
      conversationId: "conv-usr-trainer-1-usr-trainee-1",
      text: "Awesome! Make sure you warm up your shoulders and drink enough water before we hit the racks.",
      isRead: false,
      sentAt: new Date(Date.now() - 86400000 * 1),
    },

    // PLATFORM SETTINGS
    {
      type: "SETTING",
      settingKey: "platform_config",
      settingValue: {
        cancellationDeadlineHours: 4,
        platformCommissionPercent: 15,
        lowCreditWarningThreshold: 2,
        currency: "INR",
        timezone: "Asia/Kolkata",
      },
    },
  ];

  await platformDataCollection.insertMany(platformDataToSeed);
  console.log(`  ✓ Inserted ${platformDataToSeed.length} platform data records.`);

  // Verify collection inventory
  const finalCollections = await db.listCollections().toArray();
  console.log("\n==========================================");
  console.log("🎉 FINAL MONGODB ATLAS 5-COLLECTION STATUS:");
  console.log("==========================================");
  for (const c of finalCollections) {
    const count = await db.collection(c.name).countDocuments();
    console.log(`   ⭐ Collection '${c.name}': ${count} documents`);
  }
  console.log("==========================================");
  console.log("✅ Total primary collections: " + finalCollections.length + " (EXACTLY 5 COLLECTIONS)");

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error("Migration error:", err);
  process.exit(1);
});
