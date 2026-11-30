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
    const slotTrainerId = searchParams.get("trainerId");
    const slotDate = searchParams.get("date");
    const mode = searchParams.get("mode");

    if (mode === "slots" && slotTrainerId && slotDate) {
      const availability = await dbService.getTrainerSlotAvailability({
        trainerId: slotTrainerId,
        date: slotDate,
      });
      return NextResponse.json(availability);
    }

    let filter = {};
    if (session.user.role === "trainee") {
      filter.traineeId = session.user.id;
    } else if (session.user.role === "trainer") {
      filter.trainerId = session.user.id;
    }

    const bookings = await dbService.getBookings(filter);
    return NextResponse.json({ bookings });
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to fetch appointments" },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const trainerId = body.trainerId || body.coachId || body.userId;
    const date = body.date || body.scheduledDate;
    const startTime = body.startTime || body.scheduledTime || "10:00 AM";

    if (!trainerId || !date || !startTime) {
      return NextResponse.json(
        { error: "Trainer, date, and start time are required." },
        { status: 400 }
      );
    }

    const booking = await dbService.createBooking({
      traineeId: session.user.id,
      trainerId,
      workoutPlanId: body.workoutPlanId || null,
      scheduledDate: date,
      date,
      scheduledTime: startTime,
      startTime,
      endTime: body.endTime || "08:00 AM",
      totalDays: Number(body.totalDays) || 15,
      sessionType: body.sessionType || "CONSULTATION",
      trainingMode: body.trainingMode || "ONLINE",
      gymLocationId: body.gymLocationId || null,
      packageId: body.packageId || null,
      amount: Number(body.amount) || 0,
      notes: body.clientNotes || body.notes || "",
      clientNotes: body.clientNotes || body.notes || "",
      razorpayOrderId: body.razorpayOrderId || null,
      razorpayPaymentId: body.razorpayPaymentId || null,
    });

    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to book appointment" },
      { status: error.statusCode || 400 }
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
    const { action = "cancel", bookingId, reason, daysDelta, notes } = body;

    if (!bookingId) {
      return NextResponse.json({ error: "Booking ID is required." }, { status: 400 });
    }

    if (action === "cancel") {
      const result = await dbService.cancelBooking({
        bookingId,
        traineeId: session.user.role === "trainee" ? session.user.id : null,
        reason: reason || "Cancelled by trainee",
        cancelledBy: session.user.role,
      });
      return NextResponse.json(result);
    }

    if (action === "completeDay") {
      if (session.user.role !== "trainer" && session.user.role !== "admin") {
        return NextResponse.json(
          { error: "Only trainers or admins can mark session day completion." },
          { status: 403 }
        );
      }
      const result = await dbService.logSessionDayProgress({
        bookingId,
        trainerId: session.user.id,
        daysDelta: Number(daysDelta) || 1,
        notes: notes || "",
      });
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "Failed to update booking" },
      { status: 400 }
    );
  }
}
