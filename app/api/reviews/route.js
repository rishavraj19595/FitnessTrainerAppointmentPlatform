import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { dbService } from "@/lib/db";

export async function GET(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const trainerId = searchParams.get("trainerId");

    let filter = {};
    if (trainerId) {
      filter.trainerId = trainerId;
    } else if (session.user.role === "trainer") {
      filter.trainerId = session.user.id;
    } else if (session.user.role === "trainee") {
      filter.traineeId = session.user.id;
    }

    const reviews = await dbService.getTrainerReviews(filter);
    return NextResponse.json({ reviews });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch feedback reviews" },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "trainee") {
      return NextResponse.json(
        { error: "Only trainees can submit trainer feedback." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const { trainerId, rating, comment } = body;

    if (!trainerId || !rating) {
      return NextResponse.json(
        { error: "Trainer and rating are required." },
        { status: 400 }
      );
    }

    const review = await dbService.createTrainerReview({
      traineeId: session.user.id,
      trainerId,
      rating: Number(rating),
      comment: comment || "",
    });

    return NextResponse.json({ review }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to submit feedback" },
      { status: 400 }
    );
  }
}
