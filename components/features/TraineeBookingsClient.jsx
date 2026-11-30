"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { formatINR, formatDateIST, calculateSessionCancellationRefund } from "@/lib/utils";
import {
  CalendarCheck,
  Clock,
  ShieldCheck,
  AlertTriangle,
  XCircle,
  Video,
  CheckCircle2,
  Lock,
} from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

export function TraineeBookingsClient({ initialBookings = [] }) {
  const router = useRouter();
  const [bookings, setBookings] = useState(initialBookings);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [reason, setReason] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const handleOpenCancel = (booking) => {
    setCancelTarget(booking);
    setReason("");
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCancelling(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cancel",
          bookingId: cancelTarget.id,
          reason: reason.trim() || "Trainee requested mid-session cancellation",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cancellation failed");

      toast.success(
        `Session cancelled! Refund of ${formatINR(data.refundAmount)} has been initiated.`
      );
      setBookings((prev) =>
        prev.map((b) =>
          b.id === cancelTarget.id
            ? {
                ...b,
                status: "CANCELLED",
                isCancellable: false,
                refundAmount: data.refundAmount,
                cancellationDetails: {
                  refundAmount: data.refundAmount,
                  completedDaysAtCancel: data.completedDays,
                  completionPercentAtCancel: data.completionPercent,
                  reason: reason.trim() || "Trainee requested mid-session cancellation",
                },
              }
            : b
        )
      );
      setCancelTarget(null);
      router.refresh();
    } catch (err) {
      toast.error(err.message || "Could not cancel session");
    } finally {
      setCancelling(false);
    }
  };

  const modalStats = cancelTarget
    ? calculateSessionCancellationRefund({
        amount: cancelTarget.amount,
        totalDays: cancelTarget.totalDays,
        completedDays: cancelTarget.completedDays,
        status: cancelTarget.status,
      })
    : null;

  if (bookings.length === 0) {
    return (
      <Card className="text-center py-16 space-y-3">
        <CalendarCheck className="h-10 w-10 text-zinc-400 mx-auto" />
        <p className="text-sm font-semibold text-zinc-700">No appointments found</p>
        <p className="text-xs text-zinc-500 max-w-sm mx-auto">
          You haven't scheduled any gym sessions yet. Browse our certified coaches to book your first 15-day coaching program.
        </p>
        <Link href="/trainee/trainers" className="inline-block pt-2">
          <Button size="sm" className="bg-black text-white hover:bg-zinc-800 text-xs font-bold">
            Discover Coaches
          </Button>
        </Link>
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {bookings.map((booking) => {
          const stats = calculateSessionCancellationRefund({
            amount: booking.amount || 0,
            totalDays: booking.totalDays || 15,
            completedDays: booking.completedDays || 0,
            status: booking.status,
          });
          const isCancelled = booking.status === "CANCELLED";
          const isCompleted = stats.isFullyCompleted;
          const displayStatus = isCancelled
            ? "CANCELLED"
            : isCompleted
            ? "COMPLETED"
            : booking.status === "COMPLETED"
            ? "IN PROGRESS"
            : booking.status;

          return (
            <Card
              key={booking.id}
              className={`p-5 space-y-4 transition-all ${
                isCancelled ? "border-red-200 bg-red-50/10" : "hover:border-black"
              }`}
            >
              {/* Top Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-black">{booking.planTitle}</span>
                    <Badge
                      variant={
                        isCompleted ? "success" : isCancelled ? "danger" : "default"
                      }
                      className="text-[10px]"
                    >
                      {displayStatus}
                    </Badge>
                    <Badge variant="secondary" className="text-[10px]">
                      {booking.trainingMode || "ONLINE"}
                    </Badge>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-600">
                    <span>
                      Coach: <strong className="text-black">{booking.trainerName}</strong>
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-zinc-500" />
                      {formatDateIST(booking.date)} at {booking.startTime} IST
                    </span>
                    {booking.meetingLink && !isCancelled && (
                      <a
                        href={booking.meetingLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 font-bold hover:underline"
                      >
                        <Video className="h-3.5 w-3.5" /> Join Session
                      </a>
                    )}
                  </div>
                </div>

                <div className="sm:text-right flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-2 sm:pt-0 border-zinc-100">
                  <div>
                    <p className="text-[10px] text-zinc-400 font-semibold uppercase">Amount Paid</p>
                    <p className="text-base font-black text-black">{formatINR(booking.amount)}</p>
                  </div>
                  <Badge variant="secondary" className="mt-1 text-[9px] bg-zinc-100">
                    {stats.totalDays}-Day Session Pack
                  </Badge>
                </div>
              </div>

              {/* Multi-Day Session Tracker (Total vs Completed vs Available) */}
              <div className="p-3.5 rounded-xl bg-zinc-50 border border-zinc-200 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-bold text-black">
                      Total Granted: {stats.totalDays} Days
                    </span>
                    <span className="text-zinc-600">
                      Completed: <strong className="text-black">{stats.completedDays} Days</strong>
                    </span>
                    <span className="text-emerald-700 font-bold">
                      Available Left: {stats.remainingDays} Days
                    </span>
                  </div>
                  <span className="font-black text-xs text-black">
                    {stats.completionPercent}% Completed
                  </span>
                </div>

                {/* Progress Bar with 50% Threshold Marker */}
                <div className="relative w-full h-2.5 bg-zinc-200 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      stats.isBefore50Percent ? "bg-emerald-600" : "bg-black"
                    }`}
                    style={{ width: `${Math.min(100, stats.completionPercent)}%` }}
                  />
                  {/* 50% rule marker line */}
                  <div
                    title="50% Cancellation Cutoff"
                    className="absolute top-0 bottom-0 w-0.5 bg-red-500"
                    style={{ left: "50%" }}
                  />
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 text-[11px]">
                  {isCancelled ? (
                    <div className="flex items-center gap-1.5 text-red-700 font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>
                        Cancelled at {booking.cancellationDetails?.completedDaysAtCancel ?? stats.completedDays}/{stats.totalDays} days ({booking.cancellationDetails?.completionPercentAtCancel ?? stats.completionPercent}%). Refund Processed:{" "}
                        <strong className="text-black">
                          {formatINR(booking.cancellationDetails?.refundAmount ?? booking.refundAmount ?? 0)}
                        </strong>
                      </span>
                    </div>
                  ) : isCompleted ? (
                    <span className="text-emerald-700 font-bold flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Full {stats.totalDays}-day session completed!
                    </span>
                  ) : stats.isCancellable ? (
                    <>
                      <span className="text-zinc-600">
                        <ShieldCheck className="h-3.5 w-3.5 inline text-emerald-600 mr-1" />
                        Before 50% cutoff (≤{stats.maxCancellableDays}/{stats.totalDays} days) • Eligible Prorated Refund:{" "}
                        <strong className="text-black">{formatINR(stats.refundAmount)}</strong>
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenCancel(booking)}
                        className="border-red-300 text-red-700 hover:bg-red-50 text-[11px] font-bold h-7 px-3 gap-1 shrink-0"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Mid-Session ({formatINR(stats.refundAmount)} Refund)
                      </Button>
                    </>
                  ) : (
                    <div className="flex items-center justify-between w-full gap-2">
                      <span className="text-amber-800 font-semibold flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                        Cancellation locked ({stats.completionPercent}% completed — ≥50% threshold reached). Only available before 50% completion.
                      </span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled
                        className="text-[10px] font-bold h-7 px-2.5 opacity-50 cursor-not-allowed shrink-0"
                      >
                        Cannot Cancel
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {booking.clientNotes && (
                <p className="text-[11px] text-zinc-500 bg-white border border-zinc-200 rounded px-2.5 py-1.5">
                  <span className="font-semibold text-zinc-700">Your Note: </span>
                  {booking.clientNotes}
                </p>
              )}
            </Card>
          );
        })}
      </div>

      {/* Mid-Session Cancellation & Refund Breakdown Modal */}
      {cancelTarget && modalStats && (
        <Modal
          isOpen={Boolean(cancelTarget)}
          onClose={() => setCancelTarget(null)}
          title="Mid-Session Cancellation & Refund Calculation"
          maxWidth="max-w-md"
        >
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl flex items-start gap-2.5 text-amber-900">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <p>
                You have completed <strong>{modalStats.completedDays} of {modalStats.totalDays} days</strong> ({modalStats.completionPercent}%), which is under the 50% threshold—so you are eligible for a prorated refund.
              </p>
            </div>

            <div className="p-4 bg-zinc-50 border border-zinc-200 rounded-xl space-y-2">
              <div className="flex justify-between">
                <span className="text-zinc-600">Total Package Paid ({modalStats.totalDays} Days):</span>
                <span className="font-bold text-black">{formatINR(cancelTarget.amount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-600">
                  Days Completed ({modalStats.completedDays} × ~{formatINR(modalStats.perDayRate)}/day):
                </span>
                <span className="font-bold text-red-600">−{formatINR(modalStats.usedDeduction)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-600">Unused Days Remaining:</span>
                <span className="font-bold text-black">{modalStats.remainingDays} Days</span>
              </div>
              <div className="border-t border-zinc-200 pt-2 flex justify-between text-sm font-black text-emerald-700">
                <span>Net Refund You Will Receive:</span>
                <span>{formatINR(modalStats.refundAmount)}</span>
              </div>
            </div>

            <div>
              <label className="block font-bold text-zinc-700 mb-1">Reason for cancellation (optional)</label>
              <input
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g. Schedule changed / Travelling"
                className="w-full px-3 py-2 border border-zinc-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-black"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setCancelTarget(null)}
                className="text-xs font-bold h-9"
              >
                Keep Session
              </Button>
              <Button
                type="button"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="bg-red-600 text-white hover:bg-red-700 text-xs font-bold h-9"
              >
                {cancelling
                  ? "Processing Refund..."
                  : `Confirm Cancel & Refund ${formatINR(modalStats.refundAmount)}`}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
