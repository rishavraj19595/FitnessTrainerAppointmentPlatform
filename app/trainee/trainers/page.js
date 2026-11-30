"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  Filter,
  Star,
  ShieldCheck,
  Calendar,
  Clock,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { PaymentModal } from "@/components/forms/PaymentModal";
import { formatINR, evaluateTrainerSlots } from "@/lib/utils";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

export default function TraineeTrainersPage() {
  const router = useRouter();
  const { data: session } = useSession();
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState("");

  // Booking Modal State
  const [selectedTrainer, setSelectedTrainer] = useState(null);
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

  const loadSlotAvailability = async (trainer, date) => {
    if (!trainer || !date) return;
    const trainerId = trainer.id || trainer.userId || trainer._id?.toString();
    setSlotsLoading(true);
    try {
      const res = await fetch(
        `/api/bookings?mode=slots&trainerId=${encodeURIComponent(trainerId)}&date=${encodeURIComponent(date)}`
      );
      if (res.ok) {
        const data = await res.json();
        const evaluated = Array.isArray(data.slots)
          ? data.slots
          : evaluateTrainerSlots(trainer.availableSlots, data.bookedSlots || []);
        setSlotAvailability(evaluated);
        setSelectedSlot((prev) => {
          const stillAvailable = evaluated.find((s) => s.slot === prev && s.available);
          if (stillAvailable) return prev;
          const firstAvailable = evaluated.find((s) => s.available);
          return firstAvailable ? firstAvailable.slot : "";
        });
        return;
      }
    } catch (err) {
      console.error("Failed to load trainer slot availability", err);
    } finally {
      setSlotsLoading(false);
    }

    const fallback = evaluateTrainerSlots(trainer.availableSlots, []);
    setSlotAvailability(fallback);
    const firstAvailable = fallback.find((s) => s.available);
    setSelectedSlot(firstAvailable ? firstAvailable.slot : "");
  };

  useEffect(() => {
    if (selectedTrainer && bookingDate) {
      loadSlotAvailability(selectedTrainer, bookingDate);
    } else {
      setSlotAvailability([]);
    }
  }, [selectedTrainer, bookingDate]);

  const fetchTrainers = async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams();
      if (search) query.set("search", search);
      if (specialization) query.set("specialization", specialization);
      query.set("verifiedOnly", "true");

      const res = await fetch(`/api/trainers?${query.toString()}`);
      const data = await res.json();
      setTrainers(data.trainers || []);
    } catch (err) {
      toast.error("Failed to load trainers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrainers();
  }, [specialization]);

  const handleOpenBooking = (trainer) => {
    if (!session) {
      toast.info("Please sign in or join to book a personal training consultation.");
      router.push("/login?redirect=/trainee/trainers");
      return;
    }
    setSelectedTrainer(trainer);
  };

  const handleProceedToPayment = async () => {
    if (!selectedTrainer) return;
    const chosenSlot = slotAvailability.find((s) => s.slot === selectedSlot);
    if (!selectedSlot || (slotAvailability.length > 0 && !chosenSlot?.available)) {
      toast.error("Please select an available green time slot.");
      return;
    }

    const trainerId = selectedTrainer.id || selectedTrainer.userId || selectedTrainer._id?.toString();

    setSubmitting(true);
    try {
      // 1. Verify slot availability & initialize Razorpay order on server
      const orderRes = await fetch("/api/payments/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trainerId,
          scheduledDate: bookingDate,
          date: bookingDate,
          scheduledTime: selectedSlot,
          startTime: selectedSlot,
          amount: selectedTrainer.hourlyRate || 2500,
          type: "CONSULTATION",
        }),
      });

      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        if (orderRes.status === 409) {
          await loadSlotAvailability(selectedTrainer, bookingDate);
        }
        throw new Error(orderData.error || "Failed to create order");
      }

      setPendingOrder({
        orderId: orderData.orderId,
        amount: orderData.amount,
        title: `1-on-1 Session with ${selectedTrainer.name}`,
      });

      // Open Razorpay test surface
      setPaymentModalOpen(true);
    } catch (err) {
      toast.error(err.message || "Failed to initiate payment");
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaymentSuccess = async ({ orderId, paymentId, signature }) => {
    try {
      const trainerId = selectedTrainer.id || selectedTrainer.userId || selectedTrainer._id?.toString();
      // 2. Confirm booking on server with payment records
      const bookingRes = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trainerId,
          date: bookingDate,
          scheduledDate: bookingDate,
          startTime: selectedSlot,
          scheduledTime: selectedSlot,
          endTime: "08:00 AM",
          amount: selectedTrainer.hourlyRate || 2500,
          clientNotes: notes,
          notes,
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
        }),
      });

      const bookingData = await bookingRes.json();
      if (!bookingRes.ok) {
        if (bookingRes.status === 409) {
          await loadSlotAvailability(selectedTrainer, bookingDate);
        }
        throw new Error(bookingData.error || "Failed to confirm booking");
      }

      toast.success(
        `Appointment booked successfully with ${selectedTrainer.name}!`
      );
      setSelectedTrainer(null);
      router.push("/trainee/bookings");
    } catch (err) {
      toast.error(err.message || "Booking creation failed");
      throw err;
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-black tracking-tight">
          Find & Book Verified Trainers
        </h1>
        <p className="text-xs text-zinc-500 mt-1">
          Browse certified Indian fitness coaches, review credentials, and reserve training slots.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchTrainers()}
            placeholder="Search coach by name or specialization..."
            className="w-full text-xs pl-9 pr-3 py-2.5 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black bg-white"
          />
        </div>

        <select
          value={specialization}
          onChange={(e) => setSpecialization(e.target.value)}
          className="text-xs px-3 py-2.5 border border-zinc-300 rounded-lg bg-white focus:outline-none focus:ring-1 focus:ring-black font-semibold text-zinc-700"
        >
          <option value="">All Specializations</option>
          <option value="Strength Training">Strength Training</option>
          <option value="Fat Loss">Fat Loss</option>
          <option value="Muscle Hypertrophy">Muscle Hypertrophy</option>
          <option value="Olympic Weightlifting">Olympic Weightlifting</option>
          <option value="Yoga & Mobility">Yoga & Mobility</option>
          <option value="Clinical Nutrition">Clinical Nutrition</option>
        </select>

        <Button onClick={fetchTrainers} className="text-xs font-bold h-10 px-5">
          Search
        </Button>
      </div>

      {/* Trainers Grid */}
      {loading ? (
        <div className="py-16 text-center text-xs text-zinc-500">
          Loading certified trainers...
        </div>
      ) : trainers.length === 0 ? (
        <div className="py-16 text-center text-xs text-zinc-500 bg-white border border-zinc-200 rounded-2xl">
          No coaches found matching your criteria. Try resetting the filters.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {trainers.map((trainer) => (
            <Card
              key={trainer.id}
              className="flex flex-col justify-between hover:border-black transition-all p-5"
            >
              <div className="space-y-4">
                <div className="relative h-52 w-full rounded-xl overflow-hidden bg-zinc-100">
                  <img
                    src={trainer.avatar}
                    alt={trainer.name}
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute top-2.5 right-2.5 bg-black/80 backdrop-blur-sm px-2.5 py-1 rounded-full text-xs font-bold text-white flex items-center gap-1">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                    {trainer.rating} ({trainer.reviewCount})
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-base text-zinc-900">
                      {trainer.name}
                    </h3>
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  </div>
                  <p className="text-xs text-zinc-500 mt-0.5 line-clamp-2">
                    {trainer.headline}
                  </p>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    {trainer.location} • {trainer.experienceYears} Years Exp.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1">
                  {trainer.specializations?.map((spec, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded-md bg-zinc-100 text-[10px] font-semibold text-zinc-700"
                    >
                      {spec}
                    </span>
                  ))}
                </div>

                {trainer.certifications?.length > 0 && (
                  <div className="p-2 bg-zinc-50 border border-zinc-200 rounded-lg text-[10px] text-zinc-600">
                    <span className="font-bold text-black">Certification: </span>
                    {trainer.certifications[0]?.title} ({trainer.certifications[0]?.org})
                  </div>
                )}
              </div>

              <div className="pt-5 border-t border-zinc-100 mt-5 flex items-center justify-between">
                <div>
                  <p className="text-[10px] text-zinc-500 uppercase font-bold">Session Fee</p>
                  <p className="text-lg font-black text-black">
                    {formatINR(trainer.hourlyRate)}
                  </p>
                </div>
                <Button
                  onClick={() => handleOpenBooking(trainer)}
                  className="bg-black text-white hover:bg-zinc-800 text-xs font-bold h-9 px-4 gap-1.5"
                >
                  <Calendar className="h-3.5 w-3.5" /> Book Session
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Booking Form Modal */}
      {selectedTrainer && (
        <Modal
          isOpen={!!selectedTrainer && !paymentModalOpen}
          onClose={() => setSelectedTrainer(null)}
          title={`Book 1-on-1 Session with ${selectedTrainer.name}`}
          maxWidth="max-w-md"
        >
          <div className="space-y-4 text-xs">
            {/* Trainer Snapshot */}
            <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-xl flex items-center justify-between">
              <div>
                <p className="font-bold text-sm text-black">{selectedTrainer.name}</p>
                <p className="text-[11px] text-zinc-500">{selectedTrainer.location}</p>
              </div>
              <p className="font-black text-base text-black">
                {formatINR(selectedTrainer.hourlyRate)}
              </p>
            </div>

            {/* Date Selection */}
            <div>
              <label className="block font-bold text-zinc-700 mb-1">
                Select Date (IST)
              </label>
              <input
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black bg-white"
              />
            </div>

            {/* Slot Selection */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <label className="block font-bold text-zinc-700">
                  Select Time Slot (IST)
                </label>
                <div className="flex items-center gap-3 text-[10px] font-semibold">
                  <span className="inline-flex items-center gap-1 text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block" />
                    Available
                  </span>
                  <span className="inline-flex items-center gap-1 text-red-700">
                    <span className="h-2 w-2 rounded-full bg-red-500 inline-block" />
                    Unavailable / Booked
                  </span>
                </div>
              </div>
              {slotsLoading && (
                <p className="text-[11px] text-zinc-500 mb-1.5">Checking live coach availability...</p>
              )}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(slotAvailability.length > 0
                  ? slotAvailability
                  : evaluateTrainerSlots(selectedTrainer?.availableSlots, [])
                ).map((item) => {
                  const isUnavailable = !item.available;
                  const isSelected = !isUnavailable && selectedSlot === item.slot;
                  return (
                    <button
                      key={item.slot}
                      type="button"
                      disabled={isUnavailable}
                      onClick={() => setSelectedSlot(item.slot)}
                      title={
                        isUnavailable
                          ? `${item.slot} is ${item.statusLabel.toLowerCase()} on ${bookingDate}`
                          : `Select ${item.slot} (Available)`
                      }
                      className={`py-2 px-2 text-center rounded-lg border font-semibold transition-all ${
                        isUnavailable
                          ? "bg-red-50 text-red-700 border-red-300 cursor-not-allowed opacity-90"
                          : isSelected
                            ? "bg-emerald-600 text-white border-emerald-700 ring-2 ring-emerald-300 shadow-sm"
                            : "bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100 hover:border-emerald-500"
                      }`}
                    >
                      <span className="block text-xs font-bold">{item.slot}</span>
                      <span className="block text-[9px] font-semibold uppercase tracking-wide opacity-90">
                        {isUnavailable ? item.statusLabel : isSelected ? "Selected" : "Available"}
                      </span>
                    </button>
                  );
                })}
              </div>
              {!slotsLoading && slotAvailability.length > 0 && !selectedSlot && (
                <p className="mt-2 p-2 rounded-lg bg-red-50 border border-red-200 text-red-700 text-[11px] font-medium">
                  All slots on {bookingDate} are booked or unavailable. Please pick another date or coach.
                </p>
              )}
            </div>

            {/* Notes */}
            <div>
              <label className="block font-bold text-zinc-700 mb-1">
                Notes for Coach (Goals / Injuries / Questions)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Focus on squat form check; mild shoulder stiffness."
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            {/* Pricing breakdown */}
            <div className="p-3 bg-zinc-100 rounded-lg space-y-1 text-zinc-700">
              <div className="flex justify-between">
                <span>Coaching Session Fee (1 hour):</span>
                <span className="font-semibold">{formatINR(selectedTrainer.hourlyRate)}</span>
              </div>
              <div className="flex justify-between">
                <span>Platform Booking Guarantee:</span>
                <span className="font-semibold text-emerald-700">Included</span>
              </div>
              <div className="pt-2 border-t border-zinc-200 flex justify-between font-black text-black text-sm">
                <span>Total Payable (INR):</span>
                <span>{formatINR(selectedTrainer.hourlyRate)}</span>
              </div>
            </div>

            <Button
              onClick={handleProceedToPayment}
              disabled={submitting || slotsLoading || !selectedSlot}
              className="w-full h-10 bg-black text-white hover:bg-zinc-800 font-bold text-xs disabled:opacity-50"
            >
              {submitting ? "Preparing Razorpay Order..." : !selectedSlot ? "No Available Slots for Date" : "Proceed to Razorpay Checkout"}
            </Button>
          </div>
        </Modal>
      )}

      {/* Razorpay Simulated Test Modal */}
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
