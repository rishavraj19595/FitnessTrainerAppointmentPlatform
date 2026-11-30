import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbService } from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const trainee = await dbService.getTraineeByUserId(session.user.id);
    return NextResponse.json({ trainee });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch trainee profile" },
      { status: 500 }
    );
  }
}

export async function PATCH(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const allowedFields = [
      "phone",
      "bloodGroup",
      "dateOfBirth",
      "age",
      "gender",
      "city",
      "emergencyContact",
      "currentWeightKg",
      "weightKg",
      "heightCm",
      "targetWeightKg",
      "waistCm",
      "bodyFatPercent",
      "fitnessLevel",
      "trainingExperience",
      "primaryGoal",
      "fitnessGoal",
      "dietaryPreference",
      "preferredTrainingMode",
      "preferredWorkoutTiming",
      "weeklyWorkoutDays",
      "injuriesOrLimitations",
      "medicalConditions",
      "exercisesToAvoid",
      "medicalConsiderations",
      "dailySleepHours",
      "dailyWaterIntakeLiters",
      "foodAllergies",
    ];

    const updates = {};
    for (const key of allowedFields) {
      if (body[key] !== undefined) {
        updates[key] = body[key];
      }
    }

    const result = await dbService.updateTraineeProfile(session.user.id, updates);
    const updatedTrainee = await dbService.getTraineeByUserId(session.user.id);

    return NextResponse.json({
      success: true,
      trainee: updatedTrainee,
      updated: result.updated,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to update profile" },
      { status: 400 }
    );
  }
}
