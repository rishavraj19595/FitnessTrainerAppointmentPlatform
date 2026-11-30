"use client";

import React, { useState, useMemo } from "react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { toast } from "sonner";
import { Save, HeartPulse, Scale, MessageSquare, Star } from "lucide-react";
import Link from "next/link";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];

export function TraineeProfileEditor({ initialTrainee, userSession }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    phone: initialTrainee?.phone || "",
    bloodGroup: initialTrainee?.bloodGroup || "",
    age: initialTrainee?.age || "",
    gender: initialTrainee?.gender || "Male",
    city: initialTrainee?.city || "",
    emergencyContact: initialTrainee?.emergencyContact || "",
    weightKg: initialTrainee?.weightKg || initialTrainee?.currentWeightKg || 70,
    targetWeightKg: initialTrainee?.targetWeightKg || 65,
    heightCm: initialTrainee?.heightCm || 172,
    fitnessGoal: initialTrainee?.fitnessGoal || "General Fitness",
    dietaryPreference: initialTrainee?.dietaryPreference || "Vegetarian",
    trainingExperience: initialTrainee?.trainingExperience || "Beginner",
    preferredTrainingMode: initialTrainee?.preferredTrainingMode || "BOTH",
    injuriesOrLimitations: initialTrainee?.injuriesOrLimitations || "None",
    medicalConditions: initialTrainee?.medicalConditions || "None",
    exercisesToAvoid: initialTrainee?.exercisesToAvoid || "None",
  });

  const bmi = useMemo(() => {
    const w = Number(form.weightKg);
    const h = Number(form.heightCm);
    if (!w || !h) return null;
    const hM = h / 100;
    return parseFloat((w / (hM * hM)).toFixed(1));
  }, [form.weightKg, form.heightCm]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/trainees/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          weightKg: Number(form.weightKg),
          currentWeightKg: Number(form.weightKg),
          targetWeightKg: Number(form.targetWeightKg),
          heightCm: Number(form.heightCm),
          age: form.age ? Number(form.age) : null,
          fitnessLevel: form.trainingExperience,
          primaryGoal: form.fitnessGoal,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success("Fitness & medical profile updated! Your trainer can see these details.");
    } catch (err) {
      toast.error(err.message || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      {/* Left Card: Member Summary + Assigned Coach */}
      <div className="space-y-4">
        <Card className="p-6 text-center space-y-4">
          <img
            src={
              userSession.avatar ||
              "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80"
            }
            alt={userSession.name}
            className="h-24 w-24 rounded-full object-cover mx-auto border-2 border-black"
          />
          <div>
            <h2 className="font-black text-lg text-black">{userSession.name}</h2>
            <p className="text-xs text-zinc-500">{userSession.email}</p>
            <div className="flex items-center justify-center gap-2 mt-2">
              <Badge variant="secondary" className="text-[10px] uppercase">
                Trainee
              </Badge>
              {form.bloodGroup && (
                <Badge variant="outline" className="text-[10px] border-red-200 bg-red-50 text-red-700 font-black">
                  Blood: {form.bloodGroup}
                </Badge>
              )}
            </div>
          </div>

          {bmi && (
            <div className="p-3 rounded-xl bg-zinc-50 border border-zinc-200 text-xs">
              <p className="text-[10px] text-zinc-500 font-bold uppercase flex items-center justify-center gap-1">
                <Scale className="h-3.5 w-3.5" /> Current BMI
              </p>
              <p className="text-xl font-black text-black mt-0.5">{bmi}</p>
            </div>
          )}
        </Card>

        {initialTrainee?.assignedTrainer && (
          <Card className="p-5 space-y-3 bg-zinc-950 text-white">
            <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider">
              Your Assigned Coach
            </p>
            <div className="flex items-center gap-3">
              <img
                src={initialTrainee.assignedTrainer.avatar}
                alt={initialTrainee.assignedTrainer.name}
                className="h-10 w-10 rounded-full object-cover border border-zinc-700"
              />
              <div className="overflow-hidden">
                <p className="font-bold text-sm truncate">Coach {initialTrainee.assignedTrainer.name}</p>
                <p className="text-[11px] text-zinc-400 truncate">
                  {initialTrainee.assignedTrainer.headline || "Certified Trainer"}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Link href="/trainee/messages">
                <Button size="sm" className="w-full bg-white text-black hover:bg-zinc-200 text-[11px] font-bold h-8 gap-1">
                  <MessageSquare className="h-3.5 w-3.5" /> Chat
                </Button>
              </Link>
              <Link href="/trainee/messages">
                <Button
                  size="sm"
                  variant="outline"
                  className="w-full border-zinc-700 text-white hover:bg-zinc-900 text-[11px] font-bold h-8 gap-1"
                >
                  <Star className="h-3.5 w-3.5 text-amber-400" /> Feedback
                </Button>
              </Link>
            </div>
          </Card>
        )}
      </div>

      {/* Right 2 Cols: Editable Fitness & Medical Metrics */}
      <Card className="md:col-span-2 p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-zinc-100 pb-3">
          <h3 className="font-bold text-sm text-black uppercase tracking-wider flex items-center gap-2">
            <HeartPulse className="h-4 w-4 text-red-600" />
            Health, Body Metrics & Medical Parameters
          </h3>
          <span className="text-[10px] text-zinc-500 font-semibold">Shared directly with your trainer</span>
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block font-bold text-zinc-700 mb-1">Blood Group *</label>
              <select
                value={form.bloodGroup}
                onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg bg-white font-black text-red-700"
              >
                <option value="">Select...</option>
                {BLOOD_GROUPS.map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-zinc-700 mb-1">Current Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={form.weightKg}
                onChange={(e) => setForm({ ...form, weightKg: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-zinc-700 mb-1">Target Weight (kg)</label>
              <input
                type="number"
                step="0.1"
                value={form.targetWeightKg}
                onChange={(e) => setForm({ ...form, targetWeightKg: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-zinc-700 mb-1">Height (cm)</label>
              <input
                type="number"
                value={form.heightCm}
                onChange={(e) => setForm({ ...form, heightCm: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg font-bold"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-zinc-700 mb-1">Fitness Goal</label>
              <input
                type="text"
                value={form.fitnessGoal}
                onChange={(e) => setForm({ ...form, fitnessGoal: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg font-semibold"
              />
            </div>
            <div>
              <label className="block font-bold text-zinc-700 mb-1">Dietary Preference</label>
              <select
                value={form.dietaryPreference}
                onChange={(e) => setForm({ ...form, dietaryPreference: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg bg-white font-semibold"
              >
                <option value="Vegetarian">Vegetarian</option>
                <option value="Eggetarian">Eggetarian</option>
                <option value="Non-Vegetarian">Non-Vegetarian</option>
                <option value="Vegan">Vegan</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="block font-bold text-zinc-700 mb-1">Experience Level</label>
              <select
                value={form.trainingExperience}
                onChange={(e) => setForm({ ...form, trainingExperience: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg bg-white font-semibold"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-zinc-700 mb-1">Phone</label>
              <input
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-zinc-700 mb-1">Age</label>
              <input
                type="number"
                value={form.age}
                onChange={(e) => setForm({ ...form, age: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-zinc-700 mb-1">Emergency Contact</label>
              <input
                type="tel"
                value={form.emergencyContact}
                onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
                placeholder="+91 98XXX XXXXX"
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-zinc-700 mb-1">Injuries / Limitations</label>
              <input
                type="text"
                value={form.injuriesOrLimitations}
                onChange={(e) => setForm({ ...form, injuriesOrLimitations: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-zinc-700 mb-1">Medical Conditions</label>
              <input
                type="text"
                value={form.medicalConditions}
                onChange={(e) => setForm({ ...form, medicalConditions: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block font-bold text-zinc-700 mb-1">Exercises to Avoid</label>
              <input
                type="text"
                value={form.exercisesToAvoid}
                onChange={(e) => setForm({ ...form, exercisesToAvoid: e.target.value })}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <Button
              type="submit"
              disabled={saving}
              className="bg-black text-white hover:bg-zinc-800 text-xs font-bold h-9 px-6 gap-1.5"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Saving..." : "Save & Notify Trainer"}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
