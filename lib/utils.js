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

