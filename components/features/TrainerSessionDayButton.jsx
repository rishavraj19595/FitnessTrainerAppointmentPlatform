"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { toast } from "sonner";
import { CheckCircle2 } from "lucide-react";

export function TrainerSessionDayButton({ bookingId, completedDays = 0, totalDays = 15, status }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  if (status === "CANCELLED" || status === "COMPLETED" || completedDays >= totalDays) {
    return null;
  }

  const handleLogDay = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "completeDay",
          bookingId,
          daysDelta: 1,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      toast.success(
        `Day ${data.completedDays}/${data.totalDays} completed (${data.completionPercent}%). ${data.remainingDays} days available.`
      );
      router.refresh();
    } catch (err) {
      toast.error(err.message || "Failed to log session day");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      size="sm"
      disabled={loading}
      onClick={handleLogDay}
      className="bg-black text-white hover:bg-zinc-800 text-[10px] h-7 font-bold gap-1"
    >
      <CheckCircle2 className="h-3 w-3" />
      {loading ? "Saving..." : `+1 Day Done (${completedDays}/${totalDays})`}
    </Button>
  );
}
