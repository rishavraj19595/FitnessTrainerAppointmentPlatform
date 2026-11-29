import mongoose from "mongoose";

const uri =
  process.env.MONGODB_URI ||
  "mongodb+srv://rishavraj12891:12%40Fitpulse@cluster0.fmxe5cj.mongodb.net/fitpulse?retryWrites=true&w=majority";

async function cleanupAndConsolidate() {
  await mongoose.connect(uri, { family: 4 });
  const db = mongoose.connection.db;

  console.log("🔄 Enriching 'users' collection with complete profile data...");

  // Enrich trainer profiles into users
  await db.collection("users").updateOne(
    { email: "vikram@fitpulse.in" },
    {
      $set: {
        headline: "CSCS & K11 Certified Elite Strength & Bodybuilding Coach",
        bio: "Former national physique athlete with 8+ years experience coaching executives, athletes, and beginners across Mumbai. Specializing in progressive overload and hypertrophy.",
        experienceYears: 8,
        hourlyRate: 2500,
        rating: 4.95,
        reviewCount: 48,
        specializations: [
          "Strength Training",
          "Muscle Hypertrophy",
          "Injury Prevention",
          "Powerlifting",
        ],
        location: "Bandra, Mumbai (IST)",
        isVerified: true,
      },
    }
  );

  await db.collection("users").updateOne(
    { email: "ananya@fitpulse.in" },
    {
      $set: {
        headline: "ACE Certified Clinical Nutritionist & Women's Fat Loss Coach",
        bio: "Specializing in scientific fat loss, hormonal balance, PCOS/PCOD fitness management, and sustainable Indian dietary transformations without crash dieting.",
        experienceYears: 6,
        hourlyRate: 2200,
        rating: 4.91,
        reviewCount: 36,
        specializations: [
          "Fat Loss",
          "PCOS & Hormonal Health",
          "Clinical Nutrition",
          "HIIT & Cardio",
        ],
        location: "Indiranagar, Bengaluru (IST)",
        isVerified: true,
      },
    }
  );

  await db.collection("users").updateOne(
    { email: "rohit@fitpulse.in" },
    {
      $set: {
        headline: "NASM CPT & Olympic Weightlifting Performance Coach",
        bio: "Specializes in explosive power, athletic conditioning, kettlebell training, and mobility for runners and sports enthusiasts.",
        experienceYears: 7,
        hourlyRate: 2800,
        rating: 4.88,
        reviewCount: 29,
        specializations: [
          "Olympic Weightlifting",
          "Functional Fitness",
          "Speed & Agility",
          "Kettlebell",
        ],
        location: "Cyber City, Gurugram (IST)",
        isVerified: true,
      },
    }
  );

  await db.collection("users").updateOne(
    { email: "priya@fitpulse.in" },
    {
      $set: {
        headline: "Yoga Alliance RYT-500 & Mobility Specialist",
        bio: "Integrating modern biomechanics with traditional Ashtanga and Hatha yoga to enhance athletic recovery, core stability, and mental focus.",
        experienceYears: 5,
        hourlyRate: 1800,
        rating: 4.85,
        reviewCount: 22,
        specializations: [
          "Yoga & Mobility",
          "Core Conditioning",
          "Breathwork & Meditation",
          "Pilates",
        ],
        location: "Jubilee Hills, Hyderabad (IST)",
        isVerified: false,
      },
    }
  );

  // Enrich trainee profiles into users
  await db.collection("users").updateOne(
    { email: "rahul@gmail.com" },
    {
      $set: {
        fitnessGoal: "Fat Loss & Muscle Building",
        dietaryPreference: "Vegetarian",
        currentWeightKg: 78.5,
        heightCm: 175,
        trainingExperience: "Intermediate",
      },
    }
  );

  await db.collection("users").updateOne(
    { email: "sneha@gmail.com" },
    {
      $set: {
        fitnessGoal: "Core Strength & Endurance",
        dietaryPreference: "Eggetarian",
        currentWeightKg: 64.0,
        heightCm: 163,
        trainingExperience: "Beginner",
      },
    }
  );

  console.log("✅ Users enriched successfully!");

  // Drop the other 13 unnecessary collections so ONLY 'users' remains
  const collectionsToDrop = [
    "traineeprofiles",
    "attendances",
    "trainerprofiles",
    "admins",
    "notifications",
    "workoutplans",
    "platformstores",
    "bookings",
    "progresslogs",
    "payments",
    "workouttasks",
    "traineravailabilities",
    "dietcharts",
  ];

  console.log("\n🧹 Dropping extra collections to keep ONLY 'users' in MongoDB Atlas...");
  for (const name of collectionsToDrop) {
    try {
      await db.collection(name).drop();
      console.log(`   🗑️  Dropped collection: ${name}`);
    } catch (e) {
      // already dropped or not found
    }
  }

  const remaining = await db.listCollections().toArray();
  console.log("\n📁 Remaining Collections in MongoDB Atlas:");
  remaining.forEach((c) => console.log(`   ⭐ ${c.name}`));

  const totalUsers = await db.collection("users").countDocuments();
  console.log(`\n👥 Total documents in 'users' collection: ${totalUsers}`);

  await mongoose.disconnect();
  process.exit(0);
}

cleanupAndConsolidate().catch((e) => {
  console.error("Cleanup error:", e);
  process.exit(1);
});
