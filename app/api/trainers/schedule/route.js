import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import dbService from "@/lib/db";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "trainer") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [trainer, settings] = await Promise.all([
      dbService.getTrainerByUserId(session.user.id),
      dbService.getPlatformSettings(),
    ]);

    return NextResponse.json({
      hourlyRate: trainer?.hourlyRate || 2500,
      availableSlots:
        Array.isArray(trainer?.availableSlots) && trainer.availableSlots.length > 0
          ? trainer.availableSlots
          : ["06:00 AM", "07:00 AM", "08:00 AM", "05:00 PM", "06:00 PM", "07:00 PM"],
      commissionPercent: Number(settings?.commissionPercent) || 15,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user.role !== "trainer") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const res = await dbService.updateTrainerSchedule({
      trainerId: session.user.id,
      hourlyRate: body.hourlyRate,
      availableSlots: body.availableSlots,
    });

    return NextResponse.json(res);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req) {
  return POST(req);
}
