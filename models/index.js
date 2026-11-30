// CENTRALIZED MONGOOSE MODELS EXPORT (MAXIMUM 5 COLLECTIONS)
// 1. users         -> User
// 2. appointments  -> Appointment
// 3. training      -> Training
// 4. payments      -> Payment
// 5. platform_data -> PlatformData

export { default as User } from "./User.js";
export { default as Appointment } from "./Appointment.js";
export { default as Training } from "./Training.js";
export { default as Payment } from "./Payment.js";
export { default as PlatformData } from "./PlatformData.js";

// Compatibility aliases pointing to consolidated models
export { default as Booking } from "./Appointment.js";
export { default as Attendance } from "./Appointment.js";
export { default as WorkoutPlan } from "./Training.js";
export { default as DietChart } from "./Training.js";
export { default as WorkoutTask } from "./Training.js";
export { default as Notification } from "./PlatformData.js";
