# FitPulse (India) - Fitness Trainer Appointment & Management Platform

[![Next.js 14](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![JavaScript](https://img.shields.io/badge/Language-JavaScript%20(Pure)-yellow?style=for-the-badge&logo=javascript)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-black?style=for-the-badge&logo=tailwindcss)](https://tailwindcss.com/)
[![MongoDB](https://img.shields.io/badge/Database-MongoDB%20(5%20Collections)-emerald?style=for-the-badge&logo=mongodb)](https://www.mongodb.com/)
[![Razorpay](https://img.shields.io/badge/Payments-Razorpay%20(%E2%82%B9%20INR)-blue?style=for-the-badge)](https://razorpay.com/)

---

## 📌 1. Project Overview

**FitPulse** is a full-stack Fitness Trainer Appointment & Gym Operations platform tailored for the Indian fitness industry. Built 100% in **pure JavaScript (`.js` / `.jsx`)** with zero TypeScript and styled with a high-contrast black, white, and zinc aesthetic, FitPulse synchronizes **Trainee**, **Trainer**, and **Admin** portals over a clean **5-collection MongoDB architecture**.

### Core Architecture Pillars
- **100% Pure JavaScript**: Strictly ECMAScript and React JSX across all pages, API handlers, models, components, and tests.
- **Canonical 5-Collection MongoDB Schema**: All platform data lives in exactly 5 collections (`users`, `appointments`, `training`, `payments`, `platform_data`) connected via Mongoose (`lib/mongodb.js` + `lib/db.js`).
- **Real-Time Cross-Portal Synchronization**: Bookings, coach assignments, health profile updates, session day completions, refunds, ratings/reviews, 1-on-1 chat, and notifications flow seamlessly across Trainee, Trainer, and Admin views.
- **Indian Market Standards**: `₹ INR` pricing, `Asia/Kolkata` (`IST`) timestamps and slot scheduling, 18% GST invoice support, Razorpay test checkout with HMAC SHA-256 verification, Blood Group & medical safety capture, and Indian diet plans.

---

## 🗄️ 2. Canonical 5-Collection MongoDB Architecture

All Mongoose models reside in `models/` and map 1:1 to 5 MongoDB collections:

| Collection | Model File | Records Stored |
| :--- | :--- | :--- |
| **`users`** | `models/User.js` | Admin, Trainer (`hourlyRate`, `availableSlots`, `specializations`, `isVerified`), and Trainee (`bloodGroup`, `currentWeightKg`, `targetWeightKg`, `heightCm`, `fitnessGoal`, `dietaryPreference`, `medicalConditions`, `assignedTrainerId`) |
| **`appointments`** | `models/Appointment.js` | Bookings with 15-day tracking (`totalDays`, `completedDays`, `remainingDays`), `attendanceRecord` (`PRESENT`/`ABSENT`), and `cancellationDetails` (`refundAmount`, `deductedAmount`, `completionPercent`) |
| **`training`** | `models/Training.js` | Discriminator (`type`): `WORKOUT_PLAN`, `WORKOUT_TASK`, `DIET_CHART`, `PROGRESS_LOG`, `SESSION_PACKAGE`, `PACKAGE_PURCHASE`, `SESSION_TRANSACTION` |
| **`payments`** | `models/Payment.js` | Razorpay orders, verified payments, GST & 15%/85% split ledger, and `REFUND` / `REFUNDED` records with receipt numbers |
| **`platform_data`** | `models/PlatformData.js` | Discriminator (`type`): `NOTIFICATION`, `MESSAGE` (1-on-1 chat), `REVIEW` (trainer feedback/ratings), `GYM_LOCATION`, and `SETTING` (commission %, cancellation window, support contacts) |

---

## 👥 3. Role-Based Portals & Features

### 3.1 Trainee Portal (`/trainee/*`)
- **Multi-Step Onboarding (`/signup`)**: Captures account info, **Blood Group** (`A+` to `O-`), emergency contact, height, current weight, target weight, auto-computed BMI, dietary preference, fitness goal, and medical conditions.
- **Dashboard (`/trainee/dashboard`)**: IST greeting, assigned coach card (showing real consultation rate), upcoming appointments, active diet plan, and workout tasks.
- **Find Trainers & Book (`/trainee/trainers`)**: Search verified coaches, pick from their persisted IST time slots (`availableSlots`), pay via Razorpay modal, and auto-assign to that coach.
- **My Bookings & Mid-Session Cancellation (`/trainee/bookings`)**:
  - Live **15-day session tracker** showing completed days vs. remaining days (`e.g., 5 / 15 days completed, 10 remaining`).
  - **Mid-Session Cancellation & Prorated Refund Policy**: Trainees can cancel mid-session **only when `< 50%` of session days are completed** (e.g., `< 7.5` days, up to 7 of 15 days), receiving an automatic prorated refund (`paidAmount × remainingDays / totalDays`). Once `>= 50%` is completed, cancellation is locked.
  - Submit star ratings and feedback reviews directly for completed/booked coaches (`/api/reviews`).
- **Strict 1-on-1 Coach Chat (`/trainee/messages`)**: Messaging is restricted strictly between a trainee and their assigned/booked trainer (`403 Forbidden` enforced server-side otherwise).
- **Progress, Workouts, Diet, Payments & Profile (`/trainee/progress`, `/workouts`, `/diet`, `/payments`, `/profile`)**: Interactive weight trajectory chart, workout task completion, Indian meal plans, GST payment & refund totals, and editable biometrics (automatically notifies assigned coach on update).

### 3.2 Trainer Portal (`/trainer/*`)
- **Dashboard & Roster (`/trainer/dashboard`, `/trainer/trainees`)**: Displays trainees assigned explicitly or via active bookings, including their **Blood Group**, weight vs. target weight, medical considerations, and attendance rate.
- **Attendance & Session Day Logger (`/trainer/attendance`)**: Mark attendance (`PRESENT`/`ABSENT`) or increment session completion (`+1 Day Done`) on active 15-day packages, notifying the trainee immediately.
- **Workouts & Diet Builder (`/trainer/workouts`, `/trainer/diet`)**: Prescribe exercises (`sets`, `reps`, `weightKg`) and Indian macro/meal charts with automatic trainee notifications.
- **1-on-1 Trainee Messages (`/trainer/messages`)**: Chat with assigned trainees and view notifications/updates.
- **Schedule & Pricing (`/trainer/schedule`)**: Configure consultation hourly rate (`₹ INR`) and active IST slots persisted directly to `users` in MongoDB.
- **Earnings & Profile (`/trainer/earnings`, `/trainer/profile`)**: Real monthly net revenue chart (`RevenueBarChart`) and transaction ledger dynamically calculated from platform commission settings.

### 3.3 Admin Portal (`/admin/*`)
- **Dashboard & Analytics (`/admin/dashboard`, `/admin/analytics`)**: Live user counts, session metrics, revenue, dynamic commission vs. coach payout split, and database-driven `RevenueBarChart`.
- **Trainees & Trainers Management (`/admin/trainees`, `/admin/trainers`)**: Approve/reject coach verification, suspend/reactivate accounts, onboard new members/coaches, and reassign coaches.
- **Workout Plans (`/admin/workout-plans`)**: Create and manage training packages (`category`, `durationWeeks`, `sessionCount`, `price`, `benefits`) persisted in `training`.
- **Bookings & Payments (`/admin/bookings`, `/admin/payments`)**: Platform-wide audit tables with normalized IST start times, payment statuses, and refunds.
- **Platform Settings (`/admin/settings`)**: Persist commission take-rate %, cancellation notice window, and helpline contacts directly in `platform_data` (`type: "SETTING"`).

---

## 📂 4. Project Structure

```text
FitnessTrainerAppointmentPlatform/
├── app/
│   ├── layout.js, page.js, globals.css
│   ├── login/page.js, signup/page.js, forgot-password/page.js, trainers/page.js
│   ├── trainee/     # dashboard, trainers, bookings, messages, progress, workouts, diet, payments, profile
│   ├── trainer/     # dashboard, trainees, attendance, workouts, diet, messages, schedule, earnings, profile
│   ├── admin/       # dashboard, trainees, trainers, workout-plans, bookings, payments, analytics, settings
│   └── api/         # admin, admin/settings, attendance, auth/*, bookings, diet, messages,
│                    # notifications, payments/*, reviews, trainees/*, trainers/*, workouts
├── components/
│   ├── charts/      # ProgressCharts.jsx (WeightProgressChart, RevenueBarChart)
│   ├── features/    # TraineeBookingsClient.jsx, TraineeProfileEditor.jsx, TrainerSessionDayButton.jsx
│   ├── forms/       # PaymentModal.jsx
│   ├── layout/      # Navbar.jsx, Sidebar.jsx, Footer.jsx
│   └── ui/          # Badge.jsx, Button.jsx, Card.jsx, GreetingText.jsx, Modal.jsx
├── lib/             # auth.js, db.js, mongodb.js, razorpay.js, utils.js
├── models/          # index.js, User.js, Appointment.js, Training.js, Payment.js, PlatformData.js
├── scripts/         # migrate-and-seed-5collections.mjs
└── tests/           # platform.test.mjs
```

---

## ⚡ 5. Installation & Setup

### Prerequisites
- **Node.js** v18.17+
- **Local MongoDB** (`mongodb://localhost:27017/fitpulse`) or MongoDB Atlas URI

### Setup Steps
1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   Create `.env` / `.env.local` in the project root:
   ```env
   MONGODB_URI=mongodb://localhost:27017/fitpulse
   NEXTAUTH_URL=http://localhost:3000
   NEXTAUTH_SECRET=fitpulse-production-super-secret-jwt-signing-key-32chars-minimum
   NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_51Abcdef123456
   RAZORPAY_KEY_SECRET=secret_test_xyz987654321
   NEXT_PUBLIC_PLATFORM_NAME="FitPulse India"
   NEXT_PUBLIC_SUPPORT_EMAIL="support@fitpulse.in"
   NEXT_PUBLIC_DEFAULT_CURRENCY="INR"
   ```
3. **Seed the 5 MongoDB collections** (optional on fresh DB):
   ```bash
   npm run db:seed
   ```
4. **Run automated tests**:
   ```bash
   npm test
   ```
5. **Run development server or production build**:
   ```bash
   npm run dev
   # or
   npm run build && npm start
   ```

---

## 🔑 6. Seeded Demo Accounts (`fitpulse` DB)

| Role | Email | Password | Portal |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@fitpulse.in` | `Password123!` | `/admin/dashboard` |
| **Trainer** | `vikram@fitpulse.in` | `Password123!` | `/trainer/dashboard` |
| **Trainer** | `ananya@fitpulse.in` | `Password123!` | `/trainer/dashboard` |
| **Trainee** | `rahul@gmail.com` | `Password123!` | `/trainee/dashboard` |

---

## 🧪 7. Test Suite & Verification

Run the native Node.js test suite (`tests/platform.test.mjs`):
```bash
node tests/platform.test.mjs
```
Covers password hashing, Razorpay HMAC SHA-256 verification, slot double-booking prevention, package session credits, attendance calculation, trainer verification, financial 15%/85% splits, suspension enforcement, biometrics validation, package structure, time-of-day IST greeting helper, and 15-day session tracking & `< 50%` cancellation refund rules.
