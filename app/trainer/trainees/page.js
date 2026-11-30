import React from "react";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { dbService } from "@/lib/db";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import Link from "next/link";
import { Users, Dumbbell, Utensils, MessageSquare, HeartPulse } from "lucide-react";

export const revalidate = 0;

export default async function TrainerTraineesPage() {
  const session = await getServerSession(authOptions);
  if (!session || (session.user.role !== "trainer" && session.user.role !== "admin")) {
    redirect("/login?redirect=/trainer/trainees");
  }

  const trainees = await dbService.getTrainees(session.user.id);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-black tracking-tight">
            Assigned Trainee Roster
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            Review each trainee's weight, target weight, blood group, medical considerations, and send plans or coaching updates.
          </p>
        </div>
        <Link href="/trainer/messages">
          <Button size="sm" className="bg-black text-white hover:bg-zinc-800 text-xs font-bold gap-1.5 h-9">
            <MessageSquare className="h-3.5 w-3.5" /> Broadcast Update / Chat
          </Button>
        </Link>
      </div>

      {trainees.length === 0 ? (
        <Card className="text-center py-16 space-y-3">
          <Users className="h-10 w-10 text-zinc-400 mx-auto" />
          <p className="text-sm font-semibold text-zinc-700">No trainees assigned yet</p>
          <p className="text-xs text-zinc-500 max-w-sm mx-auto">
            Once trainees book sessions with you or administration assigns gym members to your roster, their complete health & fitness profiles will appear here.
          </p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {trainees.map((t) => (
            <Card key={t.id} className="p-6 space-y-4 hover:border-black transition-all">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center space-x-3">
                  <img
                    src={t.avatar || "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400"}
                    alt={t.name}
                    className="h-12 w-12 rounded-full object-cover border border-zinc-200"
                  />
                  <div>
                    <h3 className="font-bold text-base text-black flex items-center gap-2">
                      {t.name}
                      {t.bloodGroup && (
                        <Badge variant="outline" className="text-[10px] border-red-200 bg-red-50 text-red-700 font-black">
                          {t.bloodGroup}
                        </Badge>
                      )}
                    </h3>
                    <p className="text-xs text-zinc-500">{t.email}</p>
                    <p className="text-[11px] text-zinc-400">
                      {t.phone || "No phone"} {t.city ? `• ${t.city}` : ""} {t.age ? `• ${t.age} yrs` : ""}
                    </p>
                  </div>
                </div>
                <Badge variant="secondary" className="text-xs shrink-0">
                  {t.attendanceRate || 100}% Attendance
                </Badge>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 py-2.5 border-y border-zinc-100 text-xs">
                <div>
                  <span className="text-[10px] text-zinc-400 font-bold uppercase">Weight</span>
                  <p className="font-bold text-black">{t.weightKg || t.currentWeightKg || 70} kg</p>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 font-bold uppercase">Target</span>
                  <p className="font-bold text-black">{t.targetWeightKg || 65} kg</p>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 font-bold uppercase">Height / BMI</span>
                  <p className="font-bold text-black">
                    {t.heightCm || 172}cm {t.bmi ? `(${t.bmi})` : ""}
                  </p>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 font-bold uppercase">Diet</span>
                  <p className="font-bold text-black truncate">{t.dietaryPreference}</p>
                </div>
                <div>
                  <span className="text-[10px] text-zinc-400 font-bold uppercase">Level</span>
                  <p className="font-bold text-black">{t.trainingExperience}</p>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <div>
                  <span className="text-[10px] text-zinc-400 font-bold uppercase">Fitness Goal & Mode:</span>
                  <p className="font-semibold text-zinc-900 mt-0.5">
                    {t.fitnessGoal} • {t.preferredTrainingMode || t.trainingModePreference || "ONLINE & OFFLINE"}
                  </p>
                </div>

                {(t.medicalConditions !== "None" || t.injuriesOrLimitations !== "None" || t.emergencyContact) && (
                  <div className="p-2.5 rounded-lg bg-red-50/50 border border-red-100 text-[11px] text-zinc-800 space-y-0.5">
                    <p className="font-bold text-red-700 flex items-center gap-1">
                      <HeartPulse className="h-3.5 w-3.5" /> Health & Safety Notes:
                    </p>
                    {t.injuriesOrLimitations && t.injuriesOrLimitations !== "None" && (
                      <p>Injuries: <strong>{t.injuriesOrLimitations}</strong></p>
                    )}
                    {t.medicalConditions && t.medicalConditions !== "None" && (
                      <p>Medical: <strong>{t.medicalConditions}</strong></p>
                    )}
                    {t.exercisesToAvoid && t.exercisesToAvoid !== "None" && (
                      <p>Avoid: <strong>{t.exercisesToAvoid}</strong></p>
                    )}
                    {t.emergencyContact && (
                      <p>Emergency Contact: <strong>{t.emergencyContact}</strong></p>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-2 grid grid-cols-3 gap-2">
                <Link href={`/trainer/messages?peerId=${encodeURIComponent(t.id || t.userId)}`}>
                  <Button size="sm" variant="outline" className="w-full text-[11px] font-semibold h-8 gap-1">
                    <MessageSquare className="h-3 w-3" /> Chat / Update
                  </Button>
                </Link>
                <Link href="/trainer/workouts">
                  <Button size="sm" variant="outline" className="w-full text-[11px] font-semibold h-8 gap-1">
                    <Dumbbell className="h-3 w-3" /> Workout
                  </Button>
                </Link>
                <Link href="/trainer/diet">
                  <Button size="sm" className="w-full bg-black text-white hover:bg-zinc-800 text-[11px] font-semibold h-8 gap-1">
                    <Utensils className="h-3 w-3" /> Diet Chart
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
