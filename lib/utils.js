import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs) {
  return twMerge(clsx(inputs));
}

/**
 * Format INR Currency (e.g. ₹2,500 or ₹11,999)
 */
export function formatINR(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Format Date to Indian standard (DD MMM YYYY, e.g. 15 Nov 2026)
 */
export function formatDateIST(dateStr) {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

/**
 * Format Time in IST 12-hour format (e.g. 07:00 AM IST)
 */
export function formatTimeIST(dateStr) {
  if (!dateStr) return "—";
  const date = new Date(dateStr);
  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  });
}

/**
 * Returns dynamic, time-aware greeting salutation:
 * 04:00 to 11:59 (4:00 AM - 11:59 AM) => "Good morning"
 * 12:00 to 16:59 (12:00 PM - 4:59 PM) => "Good afternoon"
 * 17:00 to 03:59 (5:00 PM - 3:59 AM) => "Good evening"
 */
export function getTimeSalutation(date = new Date()) {
  try {
    const hourStr = new Intl.DateTimeFormat("en-US", {
      timeZone: "Asia/Kolkata",
      hour: "numeric",
      hour12: false,
    }).format(date);
    let hour = parseInt(hourStr, 10);
    if (hour === 24) hour = 0;

    if (hour >= 4 && hour < 12) {
      return "Good morning";
    }
    if (hour >= 12 && hour < 17) {
      return "Good afternoon";
    }
    return "Good evening";
  } catch (e) {
    const localHour = date.getHours();
    if (localHour >= 4 && localHour < 12) return "Good morning";
    if (localHour >= 12 && localHour < 17) return "Good afternoon";
    return "Good evening";
  }
}

/**
 * Returns full personalized greeting string, e.g. "Good morning, Rahul Verma"
 */
export function formatGreeting(name, role) {
  if (!name) return "";
  const salutation = getTimeSalutation();
  const coachPrefix = role === "trainer" ? "Coach " : "";
  return `${salutation}, ${coachPrefix}${name}`;
}

/**
 * Calculates multi-day coaching session progress & mid-session cancellation refund.
 * Rule: A trainee can only cancel & receive a prorated refund BEFORE 50% of the session is completed.
 * Example: ₹2,500 for 15 days -> 8 days completed (53.3% >= 50%) -> NOT cancellable.
 * Example: ₹2,500 for 15 days -> 5 days completed (33.3% < 50%)  -> Cancellable, refund ₹1,667.
 */
export function calculateSessionCancellationRefund({
  amount = 0,
  totalDays = 15,
  completedDays = 0,
  status = "CONFIRMED",
} = {}) {
  const safeTotal = Math.max(1, Number(totalDays) || 15);
  const safeCompleted = Math.min(safeTotal, Math.max(0, Number(completedDays) || 0));
  const remainingDays = Math.max(0, safeTotal - safeCompleted);
  const completionPercent = parseFloat(((safeCompleted / safeTotal) * 100).toFixed(1));
  const safeAmount = Math.max(0, Number(amount) || 0);

  const isFullyCompleted = safeCompleted >= safeTotal;
  const isTerminal = status === "CANCELLED" || isFullyCompleted;
  const isBefore50Percent = completionPercent < 50;
  const isCancellable = !isTerminal && isBefore50Percent;

  const perDayRate = parseFloat((safeAmount / safeTotal).toFixed(2));
  const usedDeduction = Math.round(safeAmount * (safeCompleted / safeTotal));
  const refundAmount = isCancellable ? Math.max(0, safeAmount - usedDeduction) : 0;

  return {
    totalDays: safeTotal,
    completedDays: safeCompleted,
    remainingDays,
    completionPercent,
    isBefore50Percent,
    isBefore25Percent: isBefore50Percent,
    isFullyCompleted,
    isCancellable,
    perDayRate,
    usedDeduction,
    refundAmount,
    maxCancellableDays: Math.max(0, Math.ceil(safeTotal * 0.5) - 1),
  };
}

export const STANDARD_IST_SLOTS = [
  "06:00 AM",
  "07:00 AM",
  "08:00 AM",
  "09:00 AM",
  "10:00 AM",
  "04:00 PM",
  "05:00 PM",
  "06:00 PM",
  "07:00 PM",
  "08:00 PM",
];

export const DEFAULT_TRAINER_SLOTS = [
  "06:00 AM",
  "07:00 AM",
  "08:00 AM",
  "05:00 PM",
  "06:00 PM",
  "07:00 PM",
];

/**
 * Evaluates all trainer slots for a given date:
 * - Red/Unavailable if trainer has blocked the slot OR another trainee already booked it
 * - Green/Available otherwise
 */
export function evaluateTrainerSlots(trainerAvailableSlots = [], bookedSlots = []) {
  const enabledSlots =
    Array.isArray(trainerAvailableSlots) && trainerAvailableSlots.length > 0
      ? trainerAvailableSlots
      : DEFAULT_TRAINER_SLOTS;
  const enabledSet = new Set(enabledSlots);
  const bookedSet = new Set((bookedSlots || []).filter(Boolean));
  const orderedSlots = Array.from(new Set([...STANDARD_IST_SLOTS, ...enabledSlots]));

  return orderedSlots.map((slot) => {
    const isTrainerEnabled = enabledSet.has(slot);
    const isBooked = bookedSet.has(slot);
    const available = isTrainerEnabled && !isBooked;
    return {
      slot,
      available,
      isTrainerEnabled,
      isBooked,
      statusLabel: isBooked ? "Booked" : !isTrainerEnabled ? "Unavailable" : "Available",
    };
  });
}



