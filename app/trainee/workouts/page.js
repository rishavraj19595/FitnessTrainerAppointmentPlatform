"use client";

import React, { useState, useEffect } from "react";
import {
  Dumbbell,
  CheckCircle2,
  Square,
  Calendar,
  Clock,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { PaymentModal } from "@/components/forms/PaymentModal";
import { formatINR, evaluateTrainerSlots } from "@/lib/utils";
import { toast } from "sonner";
import { useRouter } from "next/navigation";

export default function TraineeWorkoutsPage() {
  const router = useRouter();
  const [tasks, setTasks] = useState([]);
  const [packages, setPackages] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Package Enrollment Modal State
  const [selectedPackage, setSelectedPackage] = useState(null);
  const [selectedTrainerId, setSelectedTrainerId] = useState("");
  const [bookingDate, setBookingDate] = useState(
    new Date(Date.now() + 86400000).toISOString().split("T")[0]
  );
  const [selectedSlot, setSelectedSlot] = useState("");
  const [slotAvailability, setSlotAvailability] = useState([]);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // Razorpay Checkout Modal
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [pendingOrder, setPendingOrder] = useState(null);

  const fetchData = async () => {
    try {
      const [workoutsRes, trainersRes] = await Promise.all([
        fetch("/api/workouts"),
        fetch("/api/trainers?verifiedOnly=true"),
      ]);
      const workoutsData = await workoutsRes.json();
      const trainersData = await trainersRes.json();
      setTasks(workoutsData.tasks || []);
      setPackages(workoutsData.packages || []);
      const verifiedTrainers = trainersData.trainers || [];
      setTrainers(verifiedTrainers);
      if (verifiedTrainers.length > 0) {
        setSelectedTrainerId(verifiedTrainers[0].id || verifiedTrainers[0].userId);
      }
    } catch (err) {
      toast.error("Failed to load workout programs and routines");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const selectedTrainer = trainers.find(
    (t) => (t.id || t.userId) === selectedTrainerId
  );

  const loadSlotAvailability = async (trainerId, date, fallbackSlots = []) => {
    if (!trainerId || !date) return;
    setSlotsLoading(true);
    try {
      const res = await fetch(
        `/api/bookings?mode=slots&trainerId=${encodeURIComponent(trainerId)}&date=${encodeURIComponent(date)}`
      );
      if (res.ok) {
        const data = await res.json();
        const evaluated = Array.isArray(data.slots)
          ? data.slots
          : evaluateTrainerSlots(fallbackSlots, data.bookedSlots || []);
        setSlotAvailability(evaluated);
        setSelectedSlot((prev) => {
          const stillAvail = evaluated.find((s) => s.slot === prev && s.available);
          if (stillAvail) return prev;
          const firstAvail = evaluated.find((s) => s.available);
          return firstAvail ? firstAvail.slot : "";
        });
        return;
      }
    } catch (err) {
      console.error("Failed to check slot availability", err);
    } finally {
      setSlotsLoading(false);
    }

    const fallback = evaluateTrainerSlots(fallbackSlots, []);
    setSlotAvailability(fallback);
    const firstAvail = fallback.find((s) => s.available);
    setSelectedSlot(firstAvail ? firstAvail.slot : "");
  };

  useEffect(() => {
    if (selectedPackage && selectedTrainerId && bookingDate) {
      loadSlotAvailability(
        selectedTrainerId,
        bookingDate,
        selectedTrainer?.availableSlots || []
      );
    }
  }, [selectedPackage, selectedTrainerId, bookingDate]);

  const handleToggleTask = async (taskId) => {
    try {
      const res = await fetch("/api/workouts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success(
        data.task.status === "COMPLETED"
          ? "Workout marked completed! Great job!"
          : "Task status reverted to pending."
      );

      setTasks((prev) =>
        prev.map((t) => (t.id === taskId ? data.task : t))
      );
    } catch (err) {
      toast.error(err.message || "Failed to update task");
    }
  };

  const handleEnrollCheckout = async () => {
    if (!selectedPackage || !selectedTrainerId || !selectedSlot) {
      toast.error("Please choose a verified coach and an available green slot.");
      return;
    }

    setSubmitting(true);
    try {
      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planId: selectedPackage.id,
          trainerId: selectedTrainerId,
          scheduledDate: bookingDate,
          date: bookingDate,
          scheduledTime: selectedSlot,
          startTime: selectedSlot,
          amount: selectedPackage.price || 4999,
          type: "PACKAGE",
        }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        if (orderRes.status === 409) {
          await loadSlotAvailability(
            selectedTrainerId,
            bookingDate,
            selectedTrainer?.availableSlots || []
          );
        }
        throw new Error(orderData.error || "Failed to initialize checkout");
      }

      setPendingOrder({
        orderId: orderData.orderId,
        amount: orderData.amount,
        title: `${selectedPackage.title} (${selectedPackage.sessionCount || 12} Sessions)`,
      });
      setPaymentModalOpen(true);
    } catch (err) {
      toast.error(err.message || "Failed to proceed to payment");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaymentSuccess = async ({ orderId, paymentId }) => {
    try {
      const bookingRes = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trainerId: selectedTrainerId,
          workoutPlanId: selectedPackage.id,
          date: bookingDate,
          scheduledDate: bookingDate,
          startTime: selectedSlot,
          scheduledTime: selectedSlot,
          totalDays: Number(selectedPackage.sessionCount) || 15,
          sessionType: "PACKAGE_SESSION",
          amount: selectedPackage.price || 4999,
          clientNotes: notes || `Enrolled in ${selectedPackage.title}`,
          notes: notes || `Enrolled in ${selectedPackage.title}`,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
        }),
      });

      const bookingData = await bookingRes.json();
      if (!bookingRes.ok) {
        if (bookingRes.status === 409) {
          await loadSlotAvailability(
            selectedTrainerId,
            bookingDate,
            selectedTrainer?.availableSlots || []
          );
        }
        throw new Error(bookingData.error || "Failed to confirm package enrollment");
      }

      toast.success(`Enrolled in "${selectedPackage.title}" with ${selectedTrainer?.name || "Coach"}!`);
      setSelectedPackage(null);
      router.push("/trainee/bookings");
    } catch (err) {
      toast.error(err.message || "Package booking failed");
      throw err;
    }
  };

  return (
    <div className="space-y-10">
      {/* Section 1: Admin-Created Workout Packages */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-black tracking-tight flex items-center gap-2">
              <Sparkles className="h-6 w-6" /> Workout Packages & Programs
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              Structured multi-week training packages curated by FitPulse Administration. Enroll with your preferred coach.
            </p>
          </div>
          <Badge variant="secondary" className="text-[11px] w-fit">
            {packages.length} Active Packages
          </Badge>
        </div>

        {loading ? (
          <div className="text-center py-10 text-xs text-zinc-500">
            Loading available workout packages...
          </div>
        ) : packages.length === 0 ? (
          <Card className="text-center py-10 space-y-2">
            <Dumbbell className="h-8 w-8 text-zinc-400 mx-auto" />
            <p className="text-xs font-semibold text-zinc-600">No workout packages published yet.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {packages.map((pkg) => (
              <Card
                key={pkg.id}
                className="p-5 flex flex-col justify-between space-y-4 border-zinc-200 hover:border-black transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-zinc-500 bg-zinc-100 px-2 py-0.5 rounded">
                      {pkg.category || "Strength & Conditioning"}
                    </span>
                    <Badge variant="success" className="text-[10px]">
                      {pkg.difficulty || "Intermediate"}
                    </Badge>
                  </div>

                  <div>
                    <h2 className="text-lg font-black text-black">{pkg.title}</h2>
                    {pkg.description && (
                      <p className="text-xs text-zinc-600 mt-1 line-clamp-2">{pkg.description}</p>
                    )}
                  </div>

                  <div className="p-2.5 bg-zinc-50 rounded-xl border border-zinc-200 flex items-center justify-around text-xs font-semibold text-zinc-800">
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-zinc-500" />
                      {pkg.durationWeeks} Weeks
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-zinc-500" />
                      {pkg.sessionCount} Sessions
                    </span>
                  </div>

                  <ul className="space-y-1.5 text-xs text-zinc-600">
                    {(pkg.benefits || []).slice(0, 4).map((b, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-black shrink-0 mt-0.5" />
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="pt-4 border-t border-zinc-100 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] text-zinc-500 uppercase font-semibold">Package Price</p>
                    <p className="text-xl font-black text-black">{formatINR(pkg.price)}</p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => setSelectedPackage(pkg)}
                    className="bg-black text-white hover:bg-zinc-800 text-xs font-bold h-9 px-4"
                  >
                    Enroll & Book
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Section 2: Trainer-Assigned Daily Exercise Routines */}
      <div className="space-y-4 pt-4 border-t border-zinc-200">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-black tracking-tight">
            My Assigned Workout Routines
          </h2>
          <p className="text-xs text-zinc-500 mt-1">
            Complete the assigned exercises, sets, and repetitions provided by your certified trainer.
          </p>
        </div>

        {loading ? (
          <div className="text-center py-12 text-xs text-zinc-500">
            Loading assigned routines...
          </div>
        ) : tasks.length === 0 ? (
          <Card className="text-center py-12 space-y-2">
            <Dumbbell className="h-9 w-9 text-zinc-400 mx-auto" />
            <p className="text-sm font-semibold text-zinc-700">No daily workout routines assigned yet</p>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              Enroll in a package above or book a coach so your trainer can prescribe your daily exercise protocol here.
            </p>
          </Card>
        ) : (
          <div className="space-y-6">
            {tasks.map((task) => {
              const isCompleted = task.status === "COMPLETED";

              return (
                <Card
                  key={task.id}
                  className={`p-6 border transition-all ${
                    isCompleted ? "border-emerald-200 bg-emerald-50/20" : "border-zinc-200 bg-white"
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-zinc-100">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-black text-base text-black">{task.title}</span>
                        <Badge variant={isCompleted ? "success" : "secondary"}>
                          {isCompleted ? "Completed" : "Pending"}
                        </Badge>
                      </div>
                      <p className="text-xs text-zinc-600">
                        Assigned by <span className="font-bold text-black">{task.trainerName}</span> • Schedule: <span className="font-semibold text-black">{task.dayOfWeek}</span>
                      </p>
                      {task.description && (
                        <p className="text-xs text-zinc-500 italic mt-0.5">
                          "{task.description}"
                        </p>
                      )}
                    </div>

                    <Button
                      onClick={() => handleToggleTask(task.id)}
                      variant={isCompleted ? "outline" : "default"}
                      size="sm"
                      className="text-xs font-bold gap-1.5 h-9"
                    >
                      {isCompleted ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          Completed (Undo)
                        </>
                      ) : (
                        <>
                          <Square className="h-4 w-4" />
                          Mark Routine Complete
                        </>
                      )}
                    </Button>
                  </div>

                  <div className="pt-4 space-y-3">
                    <p className="text-[11px] font-bold text-zinc-500 uppercase tracking-wider">
                      Exercise Protocol:
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {task.exercises?.map((ex, i) => (
                        <div
                          key={i}
                          className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl space-y-1 text-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-black text-zinc-900">{ex.name}</span>
                            <span className="text-[10px] font-bold bg-white px-2 py-0.5 border rounded text-zinc-700">
                              {ex.sets} Sets × {ex.reps}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-zinc-500 pt-1">
                            <span>Target Load: <strong className="text-black">{ex.weightKg ? `${ex.weightKg} kg` : "Bodyweight"}</strong></span>
                            <span>Rest: <strong className="text-black">{ex.restSeconds || 60}s</strong></span>
                          </div>
                          {ex.instructions && (
                            <p className="text-[10px] text-zinc-500 pt-0.5">
                              Tip: {ex.instructions}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Package Enrollment Modal */}
      {selectedPackage && (
        <Modal
          isOpen={Boolean(selectedPackage)}
          onClose={() => setSelectedPackage(null)}
          title={`Enroll in ${selectedPackage.title}`}
          maxWidth="max-w-md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl flex items-center justify-between">
              <div>
                <p className="font-bold text-sm text-black">{selectedPackage.title}</p>
                <p className="text-[11px] text-zinc-500">
                  {selectedPackage.durationWeeks} Weeks • {selectedPackage.sessionCount} Sessions
                </p>
              </div>
              <p className="font-black text-base text-black">
                {formatINR(selectedPackage.price)}
              </p>
            </div>

            <div>
              <label className="block font-bold text-zinc-700 mb-1">
                Select Certified Coach
              </label>
              <select
                value={selectedTrainerId}
                onChange={(e) => setSelectedTrainerId(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black font-semibold"
              >
                {trainers.map((t) => (
                  <option key={t.id || t.userId} value={t.id || t.userId}>
                    {t.name} ({t.specializations?.[0] || "Fitness Coach"})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-zinc-700 mb-1">
                First Session Date (IST)
              </label>
              <input
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black bg-white"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block font-bold text-zinc-700">
                  Select Time Slot (IST)
                </label>
                <div className="flex items-center gap-2 text-[10px] font-semibold">
                  <span className="text-emerald-700">● Available</span>
                  <span className="text-red-700">● Unavailable / Booked</span>
                </div>
              </div>
              {slotsLoading && (
                <p className="text-[11px] text-zinc-500 mb-1">Checking slot availability...</p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {slotAvailability.map((item) => {
                  const isUnavailable = !item.available;
                  const isSelected = !isUnavailable && selectedSlot === item.slot;
                  return (
                    <button
                      key={item.slot}
                      type="button"
                      disabled={isUnavailable}
                      onClick={() => setSelectedSlot(item.slot)}
                      className={`py-2 px-2 text-center rounded-lg border font-semibold transition-all ${
                        isUnavailable
                          ? "bg-red-50 text-red-700 border-red-300 cursor-not-allowed opacity-90"
                          : isSelected
                          ? "bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-300"
                          : "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100"
                      }`}
                    >
                      <span className="block text-xs font-bold">{item.slot}</span>
                      <span className="block text-[9px] uppercase">
                        {isUnavailable ? item.statusLabel : isSelected ? "Selected" : "Available"}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block font-bold text-zinc-700 mb-1">
                Training Goals / Notes (optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share target goals or injuries for your coach..."
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <Button
              type="button"
              onClick={handleEnrollCheckout}
              disabled={submitting || slotsLoading || !selectedSlot || !selectedTrainerId}
              className="w-full h-10 bg-black text-white hover:bg-zinc-800 font-bold text-xs"
            >
              {submitting
                ? "Preparing Razorpay Order..."
                : `Pay ${formatINR(selectedPackage.price)} & Enroll`}
            </Button>
          </div>
        </Modal>
      )}

      {pendingOrder && (
        <PaymentModal
          isOpen={paymentModalOpen}
          onClose={() => setPaymentModalOpen(false)}
          amount={pendingOrder.amount}
          itemTitle={pendingOrder.title}
          orderId={pendingOrder.orderId}
          onSuccess={handlePaymentSuccess}
        />
      )}
    </div>
  );
}
