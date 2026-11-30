import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { dbService } from "@/lib/db";
import { TraineeProfileEditor } from "@/components/features/TraineeProfileEditor";

export const revalidate = 0;

export default async function TraineeProfilePage() {
  const session = await getServerSession(authOptions);
  if (!session) {
    redirect("/login?redirect=/trainee/profile");
  }

  const trainee = await dbService.getTraineeByUserId(session.user.id);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-black tracking-tight">
          Trainee Health & Fitness Profile
        </h1>
        <p className="text-xs text-zinc-500 mt-1">
          Keep your Blood Group, Weight, Target Weight, and Medical Details updated for your personal trainer.
        </p>
      </div>

      <TraineeProfileEditor initialTrainee={trainee} userSession={session.user} />
    </div>
  );
}
