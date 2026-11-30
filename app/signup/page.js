"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import {
  Dumbbell,
  ArrowRight,
  ArrowLeft,
  UserCheck,
  Dumbbell as TrainerIcon,
  HeartPulse,
  Scale,
  Target,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { toast } from "sonner";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
const GOALS = [
  "Weight Loss",
  "Weight Gain",
  "Muscle Building",
  "Body Recomposition",
  "Strength Training",
  "General Fitness",
  "Endurance Improvement",
  "Flexibility and Mobility",
  "Athletic Performance",
];

export default function SignupPage() {
  const router = useRouter();
  const [role, setRole] = useState("trainee");
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);

  // Step 1: Account
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Step 2: Personal & Medical Essentials
  const [bloodGroup, setBloodGroup] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [gender, setGender] = useState("Male");
  const [city, setCity] = useState("");
  const [emergencyContact, setEmergencyContact] = useState("");

  // Step 3: Body Measurements
  const [weightKg, setWeightKg] = useState("72");
  const [heightCm, setHeightCm] = useState("172");
  const [targetWeightKg, setTargetWeightKg] = useState("66");
  const [waistCm, setWaistCm] = useState("");
  const [bodyFatPercent, setBodyFatPercent] = useState("");
  const [fitnessLevel, setFitnessLevel] = useState("Beginner");

  // Step 4: Goals, Lifestyle & Training Preferences
  const [primaryGoal, setPrimaryGoal] = useState("Weight Loss");
  const [dietaryPreference, setDietaryPreference] = useState("Vegetarian");
  const [preferredTrainingMode, setPreferredTrainingMode] = useState("BOTH");
  const [weeklyWorkoutDays, setWeeklyWorkoutDays] = useState("4");
  const [preferredWorkoutTiming, setPreferredWorkoutTiming] = useState("Morning (07:00 - 09:00 AM)");
  const [injuriesOrLimitations, setInjuriesOrLimitations] = useState("None");
  const [medicalConditions, setMedicalConditions] = useState("None");
  const [exercisesToAvoid, setExercisesToAvoid] = useState("None");
  const [dailySleepHours, setDailySleepHours] = useState("7");
  const [dailyWaterIntakeLiters, setDailyWaterIntakeLiters] = useState("3");

  const calculatedAge = useMemo(() => {
    if (!dateOfBirth) return null;
    const dob = new Date(dateOfBirth);
    if (Number.isNaN(dob.getTime())) return null;
    const age = Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    return age > 0 && age < 110 ? age : null;
  }, [dateOfBirth]);

  const bmiData = useMemo(() => {
    const w = Number(weightKg);
    const h = Number(heightCm);
    if (!w || !h || h < 50) return null;
    const hM = h / 100;
    const value = parseFloat((w / (hM * hM)).toFixed(1));
    let label = "Normal range";
    if (value < 18.5) label = "Underweight";
    else if (value >= 25 && value < 30) label = "Overweight";
    else if (value >= 30) label = "Obese range";
    return { value, label };
  }, [weightKg, heightCm]);

  const weightDiff = useMemo(() => {
    const w = Number(weightKg);
    const tw = Number(targetWeightKg);
    if (!w || !tw) return null;
    return parseFloat((tw - w).toFixed(1));
  }, [weightKg, targetWeightKg]);

  const handleNextStep = () => {
    if (step === 1) {
      if (!name.trim() || !email.trim() || !password) {
        toast.error("Please fill in your name, email, and password.");
        return;
      }
      if (password.length < 6) {
        toast.error("Password must be at least 6 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        toast.error("Passwords do not match.");
        return;
      }
    }
    if (step === 2) {
      if (!bloodGroup) {
        toast.error("Please select your Blood Group for your trainer's medical safety record.");
        return;
      }
    }
    if (step === 3) {
      if (!weightKg || !heightCm || !targetWeightKg) {
        toast.error("Please enter your current weight, height, and target weight.");
        return;
      }
    }
    setStep((s) => Math.min(4, s + 1));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (role === "trainer") {
      if (!name.trim() || !email.trim() || !password) {
        toast.error("Please fill in all required fields.");
        return;
      }
      if (password.length < 6) {
        toast.error("Password must be at least 6 characters long.");
        return;
      }
    } else if (step < 4) {
      handleNextStep();
      return;
    }

    setLoading(true);
    try {
      const payload =
        role === "trainer"
          ? { name, email, password, role, phone }
          : {
              name,
              email,
              password,
              role: "trainee",
              phone,
              bloodGroup,
              dateOfBirth,
              age: calculatedAge,
              gender,
              city,
              emergencyContact,
              weightKg: Number(weightKg),
              currentWeightKg: Number(weightKg),
              heightCm: Number(heightCm),
              targetWeightKg: Number(targetWeightKg),
              waistCm: waistCm ? Number(waistCm) : null,
              bodyFatPercent: bodyFatPercent ? Number(bodyFatPercent) : null,
              fitnessLevel,
              trainingExperience: fitnessLevel,
              primaryGoal,
              fitnessGoal: primaryGoal,
              dietaryPreference,
              preferredTrainingMode,
              weeklyWorkoutDays: Number(weeklyWorkoutDays) || 4,
              preferredWorkoutTiming,
              injuriesOrLimitations,
              medicalConditions,
              exercisesToAvoid,
              dailySleepHours: Number(dailySleepHours) || 7,
              dailyWaterIntakeLiters: Number(dailyWaterIntakeLiters) || 3,
            };

      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to create account");
      }

      toast.success("Account & fitness profile saved! Signing you in...");

      const loginRes = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (loginRes?.error) {
        router.push("/login");
        return;
      }

      if (typeof window !== "undefined") {
        sessionStorage.setItem("fitpulse_session_active", "true");
        try {
          const bc = new BroadcastChannel("fitpulse_tab_channel");
          bc.postMessage("TAB_IS_ACTIVE");
          bc.close();
        } catch (err) {}
      }

      if (role === "trainer") {
        router.push("/trainer/dashboard");
      } else {
        router.push("/trainee/dashboard");
      }
      router.refresh();
    } catch (err) {
      toast.error(err.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center py-10 px-4 sm:px-6 lg:px-8 bg-zinc-50">
      <div className={`${role === "trainee" ? "max-w-xl" : "max-w-md"} w-full space-y-6 bg-white p-7 sm:p-8 rounded-2xl border border-zinc-200 shadow-sm`}>
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="h-12 w-12 bg-black text-white rounded-xl flex items-center justify-center font-black mx-auto">
            <Dumbbell className="h-6 w-6" />
          </div>
          <h2 className="text-2xl font-black text-zinc-950 tracking-tight">
            Create Your FitPulse Account
          </h2>
          <p className="text-xs text-zinc-500">
            {role === "trainee"
              ? "Share your body metrics, blood group, and fitness goals so your trainer can build your personalized plan."
              : "Join India's dedicated fitness and gym coaching network."}
          </p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-100 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setRole("trainee");
              setStep(1);
            }}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              role === "trainee"
                ? "bg-white text-black shadow-sm"
                : "text-zinc-600 hover:text-black"
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            I am a Trainee
          </button>
          <button
            type="button"
            onClick={() => setRole("trainer")}
            className={`py-2 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              role === "trainer"
                ? "bg-white text-black shadow-sm"
                : "text-zinc-600 hover:text-black"
            }`}
          >
            <TrainerIcon className="h-3.5 w-3.5" />
            I am a Trainer
          </button>
        </div>

        {/* Trainee Multi-Step Progress Indicator */}
        {role === "trainee" && (
          <div className="space-y-2">
            <div className="grid grid-cols-4 gap-2 text-[10px] font-bold">
              {[
                { num: 1, label: "Account" },
                { num: 2, label: "Blood & Bio" },
                { num: 3, label: "Weight & BMI" },
                { num: 4, label: "Goals & Health" },
              ].map((s) => (
                <button
                  key={s.num}
                  type="button"
                  onClick={() => s.num < step && setStep(s.num)}
                  className={`py-1.5 px-2 rounded-lg border text-center transition-all ${
                    step === s.num
                      ? "bg-black text-white border-black"
                      : step > s.num
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-zinc-50 text-zinc-400 border-zinc-200"
                  }`}
                >
                  {step > s.num ? "✓ " : `${s.num}. `}
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* TRAINER SIMPLE FORM OR TRAINEE STEP 1 */}
          {(role === "trainer" || step === 1) && (
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Aryan Sharma"
                  className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Mobile Number (+91)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
              </div>

              <div className={`grid grid-cols-1 ${role === "trainee" ? "sm:grid-cols-2" : ""} gap-3`}>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Create Password (min 6 chars) *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                {role === "trainee" && (
                  <div>
                    <label className="block text-xs font-bold text-zinc-700 mb-1">
                      Confirm Password *
                    </label>
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TRAINEE STEP 2: PERSONAL & BLOOD GROUP */}
          {role === "trainee" && step === 2 && (
            <div className="space-y-4">
              <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl flex items-center gap-2.5 text-xs text-zinc-700">
                <HeartPulse className="h-4 w-4 text-red-600 shrink-0" />
                <span>Your trainer uses your Blood Group and Emergency Contact for gym floor medical safety.</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-zinc-700 mb-1.5">
                  Blood Group *
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {BLOOD_GROUPS.map((bg) => (
                    <button
                      key={bg}
                      type="button"
                      onClick={() => setBloodGroup(bg)}
                      className={`py-2 rounded-lg border text-xs font-black transition-all ${
                        bloodGroup === bg
                          ? "bg-black text-white border-black shadow-sm"
                          : "bg-white text-zinc-700 border-zinc-300 hover:border-black"
                      }`}
                    >
                      {bg}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Date of Birth {calculatedAge ? `(Age: ${calculatedAge} yrs)` : ""}
                  </label>
                  <input
                    type="date"
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Gender
                  </label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black"
                  >
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Non-binary">Non-binary</option>
                    <option value="Prefer not to say">Prefer not to say</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Mumbai / Bengaluru / Delhi"
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Emergency Contact Number
                  </label>
                  <input
                    type="tel"
                    value={emergencyContact}
                    onChange={(e) => setEmergencyContact(e.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TRAINEE STEP 3: BODY MEASUREMENTS & LIVE BMI */}
          {role === "trainee" && step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Current Weight (kg) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="25"
                    max="250"
                    required
                    value={weightKg}
                    onChange={(e) => setWeightKg(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg font-bold focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Height (cm) *
                  </label>
                  <input
                    type="number"
                    min="100"
                    max="240"
                    required
                    value={heightCm}
                    onChange={(e) => setHeightCm(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg font-bold focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Target Weight (kg) *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="25"
                    max="250"
                    required
                    value={targetWeightKg}
                    onChange={(e) => setTargetWeightKg(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg font-bold focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
              </div>

              {/* Live BMI & Weight Change Snapshot */}
              {bmiData && (
                <div className="p-3.5 rounded-xl bg-zinc-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <Scale className="h-5 w-5 text-emerald-400 shrink-0" />
                    <div>
                      <p className="font-black text-sm">
                        Calculated BMI: {bmiData.value}{" "}
                        <span className="text-[11px] font-semibold text-emerald-400">({bmiData.label})</span>
                      </p>
                      <p className="text-[10px] text-zinc-400">
                        BMI is an approximate screening reference; your trainer evaluates muscle mass & composition too.
                      </p>
                    </div>
                  </div>
                  {weightDiff !== null && (
                    <div className="bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-lg text-center shrink-0">
                      <p className="text-[9px] text-zinc-400 uppercase font-bold">Goal Change</p>
                      <p className="font-black text-xs text-white">
                        {weightDiff > 0 ? `+${weightDiff}` : weightDiff} kg
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Waist (cm, optional)
                  </label>
                  <input
                    type="number"
                    value={waistCm}
                    onChange={(e) => setWaistCm(e.target.value)}
                    placeholder="e.g. 84"
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Body Fat % (optional)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    value={bodyFatPercent}
                    onChange={(e) => setBodyFatPercent(e.target.value)}
                    placeholder="e.g. 20"
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Fitness Level
                  </label>
                  <select
                    value={fitnessLevel}
                    onChange={(e) => setFitnessLevel(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black font-semibold"
                  >
                    <option value="Beginner">Beginner</option>
                    <option value="Intermediate">Intermediate</option>
                    <option value="Advanced">Advanced</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* TRAINEE STEP 4: GOALS, PREFERENCES & MEDICAL NOTES */}
          {role === "trainee" && step === 4 && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Primary Fitness Goal
                  </label>
                  <select
                    value={primaryGoal}
                    onChange={(e) => setPrimaryGoal(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg bg-white font-semibold focus:outline-none focus:ring-1 focus:ring-black"
                  >
                    {GOALS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Dietary Preference
                  </label>
                  <select
                    value={dietaryPreference}
                    onChange={(e) => setDietaryPreference(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg bg-white font-semibold focus:outline-none focus:ring-1 focus:ring-black"
                  >
                    <option value="Vegetarian">Vegetarian (Indian Veg)</option>
                    <option value="Eggetarian">Eggetarian</option>
                    <option value="Non-Vegetarian">Non-Vegetarian</option>
                    <option value="Vegan">Vegan</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Training Mode
                  </label>
                  <select
                    value={preferredTrainingMode}
                    onChange={(e) => setPreferredTrainingMode(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black"
                  >
                    <option value="BOTH">Online & Offline</option>
                    <option value="ONLINE">Online Only</option>
                    <option value="OFFLINE">Offline Gym Only</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Workout Days / Week
                  </label>
                  <select
                    value={weeklyWorkoutDays}
                    onChange={(e) => setWeeklyWorkoutDays(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black"
                  >
                    {[2, 3, 4, 5, 6, 7].map((d) => (
                      <option key={d} value={d}>
                        {d} Days / Week
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Preferred Timing
                  </label>
                  <select
                    value={preferredWorkoutTiming}
                    onChange={(e) => setPreferredWorkoutTiming(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black"
                  >
                    <option value="Morning (06:00 - 09:00 AM)">Morning (6-9 AM)</option>
                    <option value="Mid-Day (10:00 AM - 02:00 PM)">Mid-Day</option>
                    <option value="Evening (05:00 - 09:00 PM)">Evening (5-9 PM)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Injuries or Physical Limitations
                  </label>
                  <input
                    type="text"
                    value={injuriesOrLimitations}
                    onChange={(e) => setInjuriesOrLimitations(e.target.value)}
                    placeholder="e.g. Lower back stiffness, knee pain, or None"
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Medical Conditions / Allergies
                  </label>
                  <input
                    type="text"
                    value={medicalConditions}
                    onChange={(e) => setMedicalConditions(e.target.value)}
                    placeholder="e.g. Asthma, Thyroid, Lactose intolerant, or None"
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Exercises to Avoid
                  </label>
                  <input
                    type="text"
                    value={exercisesToAvoid}
                    onChange={(e) => setExercisesToAvoid(e.target.value)}
                    placeholder="e.g. Heavy deadlifts / None"
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Sleep (Hours / Day)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="3"
                    max="14"
                    value={dailySleepHours}
                    onChange={(e) => setDailySleepHours(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-zinc-700 mb-1">
                    Water Intake (L / Day)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="10"
                    value={dailyWaterIntakeLiters}
                    onChange={(e) => setDailyWaterIntakeLiters(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="pt-3 flex items-center gap-2">
            {role === "trainee" && step > 1 && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="h-10 px-4 text-xs font-bold gap-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back
              </Button>
            )}

            {role === "trainee" && step < 4 ? (
              <Button
                type="button"
                onClick={handleNextStep}
                className="flex-1 h-10 bg-black text-white hover:bg-zinc-800 font-bold text-xs shadow-sm flex items-center justify-center gap-2"
              >
                Continue (Step {step} of 4) <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={loading}
                className="flex-1 h-10 bg-black text-white hover:bg-zinc-800 font-bold text-xs shadow-sm flex items-center justify-center gap-2"
              >
                {loading
                  ? "Creating Account..."
                  : role === "trainer"
                  ? "Register as Trainer"
                  : "Complete Onboarding & Join FitPulse"}
                <CheckCircle2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </form>

        <p className="text-center text-xs text-zinc-500">
          Already registered?{" "}
          <Link href="/login" className="font-bold text-black hover:underline">
            Sign In here
          </Link>
        </p>
      </div>
    </div>
  );
}
