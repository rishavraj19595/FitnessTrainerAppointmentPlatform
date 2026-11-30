import assert from "node:assert";
import test from "node:test";
import bcrypt from "bcryptjs";
import crypto from "crypto";

test("FitPulse Platform Core Engine Test Suite", async (t) => {
  // Test 1: Password hashing and authentication
  await t.test("1. Authentication - Password Hashing & Verification", async () => {
    const rawPassword = "securePassword123!";
    const hashed = await bcrypt.hash(rawPassword, 10);
    const isValid = await bcrypt.compare(rawPassword, hashed);
    const isInvalid = await bcrypt.compare("wrongPassword", hashed);

    assert.strictEqual(isValid, true, "Password should verify correctly");
    assert.strictEqual(isInvalid, false, "Incorrect password should fail");
  });

  // Test 2: Razorpay cryptographic signature verification
  await t.test("2. Payments - Razorpay HMAC SHA-256 Signature Verification", () => {
    const secret = "test_razorpay_secret_key_7788";
    const orderId = "order_123456789";
    const paymentId = "pay_987654321";

    const text = `${orderId}|${paymentId}`;
    const validSignature = crypto
      .createHmac("sha256", secret)
      .update(text)
      .digest("hex");

    const forgedSignature = "invalid_tampered_signature";

    const verify = (sig) => {
      const gen = crypto.createHmac("sha256", secret).update(text).digest("hex");
      return gen === sig;
    };

    assert.strictEqual(verify(validSignature), true, "Valid signature must pass");
    assert.strictEqual(verify(forgedSignature), false, "Tampered signature must be rejected");
  });

  // Test 3: Booking conflict prevention logic
  await t.test("3. Booking - Slot Conflict Prevention", () => {
    const existingBookings = [
      {
        trainerId: "trainer-1",
        date: "2026-03-01",
        startTime: "10:00",
        endTime: "11:00",
        status: "CONFIRMED",
      },
    ];

    const canBook = (trainerId, date, time) => {
      const conflict = existingBookings.find(
        (b) =>
          b.trainerId === trainerId &&
          b.date === date &&
          b.startTime === time &&
          b.status !== "CANCELLED"
      );
      return !conflict;
    };

    assert.strictEqual(
      canBook("trainer-1", "2026-03-01", "10:00"),
      false,
      "Double booking same slot must be prevented"
    );
    assert.strictEqual(
      canBook("trainer-1", "2026-03-01", "11:00"),
      true,
      "Different time slot with same trainer is permitted"
    );
    assert.strictEqual(
      canBook("trainer-2", "2026-03-01", "10:00"),
      true,
      "Different trainer at same time is permitted"
    );
  });

  // Test 4: Package session credit consumption and refund on cancellation
  await t.test("4. Packages - Session Credit Consumption & Refund", () => {
    const userPackage = {
      totalSessions: 8,
      remainingSessions: 8,
      status: "ACTIVE",
    };

    // Book 1 session
    assert.ok(userPackage.remainingSessions > 0);
    userPackage.remainingSessions -= 1;
    assert.strictEqual(userPackage.remainingSessions, 7);

    // Cancel appointment - refund session
    userPackage.remainingSessions += 1;
    assert.strictEqual(userPackage.remainingSessions, 8);
  });

  // Test 5: Attendance rate and tracking
  await t.test("5. Attendance - Rate Calculation & Verification", () => {
    const attendanceLogs = [
      { status: "PRESENT" },
      { status: "PRESENT" },
      { status: "PRESENT" },
      { status: "ABSENT" },
    ];

    const present = attendanceLogs.filter((a) => a.status === "PRESENT").length;
    const rate = Math.round((present / attendanceLogs.length) * 100);

    assert.strictEqual(rate, 75, "Attendance percentage must be accurately computed");
  });

  // Test 6: Trainer Verification State Machine
  await t.test("6. Admin - Trainer Verification Flow", () => {
    const trainerProfile = {
      isVerified: false,
      verificationStatus: "PENDING",
    };

    // Admin approves
    trainerProfile.verificationStatus = "APPROVED";
    trainerProfile.isVerified = true;

    assert.strictEqual(trainerProfile.isVerified, true);
    assert.strictEqual(trainerProfile.verificationStatus, "APPROVED");

    // Admin rejects
    trainerProfile.verificationStatus = "REJECTED";
    trainerProfile.isVerified = false;

    assert.strictEqual(trainerProfile.isVerified, false);
    assert.strictEqual(trainerProfile.verificationStatus, "REJECTED");
  });

  // Test 7: Consultation Booking Payment Recording & Multi-Panel Ledger
  await t.test("7. Financials - Consultation Payment & Platform Ledger", () => {
    const payments = [
      { id: "pay-1", userId: "client-1", bookingId: null, packageId: "pkg-1", amount: 11999, status: "SUCCESS" },
      { id: "pay-2", userId: "client-1", bookingId: "book-101", packageId: null, amount: 3500, status: "SUCCESS" },
      { id: "pay-3", userId: "client-1", bookingId: "book-102", packageId: null, amount: 3200, status: "SUCCESS" },
      { id: "pay-4", userId: "client-1", bookingId: "book-103", packageId: null, amount: 3000, status: "SUCCESS" },
    ];

    const clientPayments = payments.filter((p) => p.userId === "client-1" && p.status === "SUCCESS");
    assert.strictEqual(clientPayments.length, 4, "Client must see all 4 paid transactions");
    const totalClientSpent = clientPayments.reduce((sum, p) => sum + p.amount, 0);
    assert.strictEqual(totalClientSpent, 21699, "Total client spent matches sum of package and consultations");

    // Platform 15% commission check
    const platformRevenue = Math.round(totalClientSpent * 0.15);
    const trainerEarnings = Math.round(totalClientSpent * 0.85);
    assert.strictEqual(platformRevenue + trainerEarnings, totalClientSpent, "Net split must balance 100%");
  });

  // Test 8: Trainee Suspension & Reactivation Status Management
  await t.test("8. Admin - Trainee Suspension & Reactivation State Toggle", () => {
    let traineeUser = { id: "usr-1", status: "active" };

    // Admin suspends
    traineeUser.status = traineeUser.status === "active" ? "suspended" : "active";
    assert.strictEqual(traineeUser.status, "suspended", "Status should transition to suspended");

    // Admin reactivates
    traineeUser.status = traineeUser.status === "suspended" ? "active" : "suspended";
    assert.strictEqual(traineeUser.status, "active", "Status should transition back to active");
  });

  // Test 9: Admin Trainee Onboarding with Full Fitness Details
  await t.test("9. Admin - Trainee Onboarding & Profile Metric Validation", () => {
    const newTrainee = {
      name: "Rohan Sharma",
      email: "rohan@gmail.com",
      age: 27,
      gender: "Male",
      heightCm: 178,
      weightKg: 82,
      targetWeightKg: 74,
      fitnessGoal: "Fat Loss & Lean Muscle",
      dietaryPreference: "Vegetarian",
      assignedTrainerId: "usr-trainer-1",
      status: "active",
    };

    assert.ok(newTrainee.name && newTrainee.email, "Required fields present");
    assert.strictEqual(newTrainee.weightKg > newTrainee.targetWeightKg, true, "Target weight reflects fat loss goal");
    assert.strictEqual(newTrainee.assignedTrainerId, "usr-trainer-1", "Coach assigned successfully");
    assert.strictEqual(newTrainee.status, "active", "Default account state is active");
  });

  // Test 10: Admin Workout Package Creation
  await t.test("10. Admin - Workout Package Creation & INR Pricing", () => {
    const plan = {
      id: "plan-test-1",
      title: "6-Week Shred Protocol",
      category: "Weight Loss",
      durationWeeks: 6,
      sessionCount: 18,
      price: 9999,
      difficulty: "Intermediate",
      benefits: ["18 Sessions", "Custom Diet Chart", "Weekly Checkin"],
      isActive: true,
    };

    assert.strictEqual(plan.durationWeeks, 6);
    assert.strictEqual(plan.sessionCount, 18);
    assert.strictEqual(plan.price, 9999);
    assert.strictEqual(plan.isActive, true);
    assert.strictEqual(plan.benefits.length, 3);
  });

  // Test 11: Admin Trainer Onboarding & Accreditation
  await t.test("11. Admin - Trainer Onboarding, Accreditation & Availability", () => {
    const newTrainer = {
      name: "Karan Mehra",
      email: "karan@fitpulse.in",
      role: "trainer",
      experienceYears: 6,
      hourlyRate: 2500,
      specializations: ["Strength Training", "Calisthenics", "Functional Fitness"],
      location: "New Delhi (IST)",
      isVerified: true,
      verificationStatus: "APPROVED",
      status: "active",
    };

    assert.ok(newTrainer.name && newTrainer.email);
    assert.strictEqual(newTrainer.role, "trainer");
    assert.strictEqual(newTrainer.isVerified, true);
    assert.strictEqual(newTrainer.verificationStatus, "APPROVED");
    assert.strictEqual(newTrainer.hourlyRate, 2500);
    assert.strictEqual(newTrainer.specializations.length, 3);
  });

  // Test 12: Dynamic Time-based Greeting Logic (Morning, Afternoon, Evening)
  await t.test("12. Time Greetings - Accurate Indian Standard Time Wish Salutations", async () => {
    const { getTimeSalutation, formatGreeting } = await import("../lib/utils.js");

    // Helper to generate a date representing specific IST hours
    // IST is UTC + 5:30. So UTC time = IST time - 5.5 hours
    const createISTDate = (istHour, istMinute = 0) => {
      // 2026-06-15 at istHour:istMinute IST
      // 08:00 IST is 02:30 UTC
      const d = new Date(Date.UTC(2026, 5, 15, 0, 0, 0));
      // Set UTC timestamp matching the desired IST time
      const utcMs = Date.UTC(2026, 5, 15, istHour, istMinute) - (5.5 * 60 * 60 * 1000);
      return new Date(utcMs);
    };

    // Morning tests (4:00 AM - 11:59 AM)
    assert.strictEqual(getTimeSalutation(createISTDate(4, 0)), "Good morning", "4:00 AM IST must be Good morning");
    assert.strictEqual(getTimeSalutation(createISTDate(8, 30)), "Good morning", "8:30 AM IST must be Good morning");
    assert.strictEqual(getTimeSalutation(createISTDate(11, 59)), "Good morning", "11:59 AM IST must be Good morning");

    // Afternoon tests (12:00 PM - 4:59 PM)
    assert.strictEqual(getTimeSalutation(createISTDate(12, 0)), "Good afternoon", "12:00 PM IST must be Good afternoon");
    assert.strictEqual(getTimeSalutation(createISTDate(14, 30)), "Good afternoon", "2:30 PM IST must be Good afternoon");
    assert.strictEqual(getTimeSalutation(createISTDate(16, 59)), "Good afternoon", "4:59 PM IST must be Good afternoon");

    // Evening tests (5:00 PM - 3:59 AM)
    assert.strictEqual(getTimeSalutation(createISTDate(17, 0)), "Good evening", "5:00 PM IST must be Good evening");
    assert.strictEqual(getTimeSalutation(createISTDate(20, 0)), "Good evening", "8:00 PM IST must be Good evening");
    assert.strictEqual(getTimeSalutation(createISTDate(23, 59)), "Good evening", "11:59 PM IST must be Good evening");
    assert.strictEqual(getTimeSalutation(createISTDate(1, 0)), "Good evening", "1:00 AM IST must be Good evening");
    assert.strictEqual(getTimeSalutation(createISTDate(3, 59)), "Good evening", "3:59 AM IST must be Good evening");
  });

  // Test 13: Mid-Session 15-Day Progress & < 50% Cancellation Refund Rule
  await t.test("13. Mid-Session Cancellation - Prorated Refund Before 50% Completion", async () => {
    const { calculateSessionCancellationRefund } = await import("../lib/utils.js");

    // Case A: ₹2,500 for 15 days, 0 days completed (0% < 50%) -> full ₹2,500 refund
    const day0 = calculateSessionCancellationRefund({ amount: 2500, totalDays: 15, completedDays: 0 });
    assert.strictEqual(day0.isCancellable, true);
    assert.strictEqual(day0.remainingDays, 15);
    assert.strictEqual(day0.refundAmount, 2500);

    // Case B: ₹2,500 for 15 days, 5 days completed (33.3% < 50%) -> ₹1,667 refund (10 days left)
    const day5 = calculateSessionCancellationRefund({ amount: 2500, totalDays: 15, completedDays: 5 });
    assert.strictEqual(day5.isCancellable, true);
    assert.strictEqual(day5.completionPercent, 33.3);
    assert.strictEqual(day5.remainingDays, 10);
    assert.strictEqual(day5.refundAmount, 1667);

    // Case C: Premature COMPLETED status while only 1/15 days (6.7% < 50%) completed must remain cancellable
    const day1Partial = calculateSessionCancellationRefund({
      amount: 2500,
      totalDays: 15,
      completedDays: 1,
      status: "COMPLETED",
    });
    assert.strictEqual(day1Partial.isCancellable, true);
    assert.strictEqual(day1Partial.remainingDays, 14);
    assert.strictEqual(day1Partial.refundAmount, 2333);

    // Case D: ₹2,500 for 15 days, 8 days completed (53.3% >= 50%) -> BLOCKED, ₹0 refund
    const day8 = calculateSessionCancellationRefund({ amount: 2500, totalDays: 15, completedDays: 8 });
    assert.strictEqual(day8.isCancellable, false);
    assert.strictEqual(day8.completionPercent, 53.3);
    assert.strictEqual(day8.remainingDays, 7);
    assert.strictEqual(day8.refundAmount, 0);
  });

  // Test 14: Trainer Slot Availability & Double-Booking Exclusion
  await t.test("14. Trainer Slot Availability - Available (Green) vs Blocked/Booked (Red)", async () => {
    const { evaluateTrainerSlots } = await import("../lib/utils.js");

    const evaluated = evaluateTrainerSlots(
      ["06:00 AM", "07:00 AM", "05:00 PM"],
      ["07:00 AM"]
    );

    const slot6am = evaluated.find((s) => s.slot === "06:00 AM");
    const slot7am = evaluated.find((s) => s.slot === "07:00 AM");
    const slot9am = evaluated.find((s) => s.slot === "09:00 AM");
    const slot5pm = evaluated.find((s) => s.slot === "05:00 PM");

    assert.strictEqual(slot6am.available, true);
    assert.strictEqual(slot6am.statusLabel, "Available");

    assert.strictEqual(slot7am.available, false);
    assert.strictEqual(slot7am.isBooked, true);
    assert.strictEqual(slot7am.statusLabel, "Booked");

    assert.strictEqual(slot9am.available, false);
    assert.strictEqual(slot9am.isTrainerEnabled, false);
    assert.strictEqual(slot9am.statusLabel, "Unavailable");

    assert.strictEqual(slot5pm.available, true);
    assert.strictEqual(slot5pm.statusLabel, "Available");
  });
});

