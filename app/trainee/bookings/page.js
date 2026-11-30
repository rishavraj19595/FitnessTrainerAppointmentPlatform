import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { dbService } from "@/lib/db";
import { Button } from "@/components/ui/Button";
import { TraineeBookingsClient } from "@/components/features/TraineeBookingsClient";
import Link from "next/link";

export const revalidate = 0;

export default async function TraineeBookingsPage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/login?redirect=/trainee/bookings");
  }

  const bookings = await dbService.getBookings({ traineeId: session.user.id });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-black tracking-tight">
            My Training Appointments & Session Progress
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Track your 15-day session completion, available days remaining, and mid-session cancellation refunds (eligible before 50% completion).
          </p>
        </div>
        <Link href="/trainee/trainers">
          <Button size="sm" className="bg-black text-white hover:bg-zinc-800 font-bold text-xs h-9">
            + Book New Session
          </Button>
        </Link>
      </div>

      <TraineeBookingsClient initialBookings={bookings} />
    </div>
  );
}
