import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://rishavraj12891:12%40Fitpulse@cluster0.fmxe5cj.mongodb.net/fitpulse?retryWrites=true&w=majority";

console.log("🚀 Connecting to MongoDB Atlas...");

// Define single consolidated User schema for essential user data only
const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    role: { type: String, enum: ["admin", "trainer", "trainee"], required: true },
    phone: { type: String, default: "" },
    avatar: { type: String, default: "" },
    status: { type: String, default: "active" },
    // Consolidated profile details embedded directly to avoid multiple collections
    headline: { type: String, default: "" },
    bio: { type: String, default: "" },
    experienceYears: { type: Number, default: 0 },
    hourlyRate: { type: Number, default: 0 },
    specializations: { type: [String], default: [] },
    fitnessGoal: { type: String, default: "" },
    dietaryPreference: { type: String, default: "" },
    currentWeightKg: { type: Number, default: 0 },
    heightCm: { type: Number, default: 0 },
    assignedTrainerId: { type: String, default: null },
  },
  {
    timestamps: true,
    strict: false,
  }
);

const User = mongoose.models.User || mongoose.model("User", UserSchema);

async function seedUsers() {
  try {
    await mongoose.connect(MONGODB_URI, {
      serverSelectionTimeoutMS: 8000,
      family: 4,
    });
    console.log("✅ Successfully connected to MongoDB Atlas!");

    const salt = bcrypt.genSaltSync(10);
    const hash = (pw) => bcrypt.hashSync(pw, salt);
    const defaultPasswordHash = hash("Password123!");

    const initialUsers = [
      {
        name: "Devendra Singhal (Admin)",
        email: "admin@fitpulse.in",
        password: defaultPasswordHash,
        role: "admin",
        phone: "+91 98765 43210",
        avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&auto=format&fit=crop&q=80",
        status: "active",
      },
      {
        name: "Vikram Malhotra",
        email: "vikram@fitpulse.in",
        password: defaultPasswordHash,
        role: "trainer",
        phone: "+91 98201 12345",
        avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80",
        status: "active",
        headline: "CSCS & K11 Certified Elite Strength & Bodybuilding Coach",
        bio: "Former national physique athlete with 8+ years experience coaching executives, athletes, and beginners across Mumbai.",
        experienceYears: 8,
        hourlyRate: 2500,
        specializations: ["Strength Training", "Muscle Hypertrophy", "Injury Prevention", "Powerlifting"],
      },
      {
        name: "Ananya Sen",
        email: "ananya@fitpulse.in",
        password: defaultPasswordHash,
        role: "trainer",
        phone: "+91 98450 67890",
        avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80",
        status: "active",
        headline: "ACE Certified Clinical Nutritionist & Women's Fat Loss Coach",
        bio: "Specializing in scientific fat loss, hormonal balance, PCOS/PCOD fitness management, and sustainable Indian dietary transformations.",
        experienceYears: 6,
        hourlyRate: 2200,
        specializations: ["Fat Loss", "PCOS & Hormonal Health", "Clinical Nutrition", "HIIT & Cardio"],
      },
      {
        name: "Rohit Sharma",
        email: "rohit@fitpulse.in",
        password: defaultPasswordHash,
        role: "trainer",
        phone: "+91 98111 22334",
        avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&auto=format&fit=crop&q=80",
        status: "active",
        headline: "NASM CPT & Olympic Weightlifting Performance Coach",
        bio: "Specializes in explosive power, athletic conditioning, kettlebell training, and mobility for runners and sports enthusiasts.",
        experienceYears: 7,
        hourlyRate: 2800,
        specializations: ["Olympic Weightlifting", "Functional Fitness", "Speed & Agility", "Kettlebell"],
      },
      {
        name: "Priya Nair",
        email: "priya@fitpulse.in",
        password: defaultPasswordHash,
        role: "trainer",
        phone: "+91 98480 99887",
        avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&auto=format&fit=crop&q=80",
        status: "active",
        headline: "Yoga Alliance RYT-500 & Mobility Specialist",
        bio: "Integrating modern biomechanics with traditional Ashtanga and Hatha yoga to enhance athletic recovery and mental focus.",
        experienceYears: 5,
        hourlyRate: 1800,
        specializations: ["Yoga & Mobility", "Core Conditioning", "Breathwork & Meditation", "Pilates"],
      },
      {
        name: "Rahul Verma",
        email: "rahul@gmail.com",
        password: defaultPasswordHash,
        role: "trainee",
        phone: "+91 99887 76655",
        avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&auto=format&fit=crop&q=80",
        status: "active",
        fitnessGoal: "Fat Loss & Muscle Building",
        dietaryPreference: "Vegetarian",
        currentWeightKg: 78.5,
        heightCm: 175,
      },
      {
        name: "Sneha Patel",
        email: "sneha@gmail.com",
        password: defaultPasswordHash,
        role: "trainee",
        phone: "+91 98777 66554",
        avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&auto=format&fit=crop&q=80",
        status: "active",
        fitnessGoal: "Core Strength & Endurance",
        dietaryPreference: "Eggetarian",
        currentWeightKg: 64.0,
        heightCm: 163,
      },
    ];

    let insertedCount = 0;
    for (const u of initialUsers) {
      const existing = await User.findOne({ email: u.email.toLowerCase() });
      if (!existing) {
        await User.create(u);
        console.log(`  + Created user: ${u.name} (${u.role}) - ${u.email}`);
        insertedCount++;
      } else {
        console.log(`  = User already exists: ${u.name} (${u.role}) - ${u.email}`);
      }
    }

    const totalUsers = await User.countDocuments();
    const collections = await mongoose.connection.db.listCollections().toArray();

    console.log(`\n🎉 Done! Total users in MongoDB 'users' collection: ${totalUsers}`);
    console.log(`📁 Collections in database: ${collections.map((c) => c.name).join(", ")}`);
    console.log("🔒 Only 1 clean collection ('users') created as requested.");

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error("\n❌ MongoDB Atlas Connection Error:", err.message);
    if (err.message.includes("whitelist") || err.message.includes("ReplicaSetNoPrimary")) {
      console.log("\n⚠️  ACTION REQUIRED IN MONGODB ATLAS:");
      console.log("   MongoDB Atlas is blocking the IP address.");
      console.log("   1. Go to https://cloud.mongodb.com");
      console.log("   2. In the left menu, click 'Network Access'");
      console.log("   3. Click 'Add IP Address'");
      console.log("   4. Click 'ALLOW ACCESS FROM ANYWHERE' (0.0.0.0/0)");
      console.log("   5. Click 'Confirm'");
    }
    process.exit(1);
  }
}

seedUsers();
