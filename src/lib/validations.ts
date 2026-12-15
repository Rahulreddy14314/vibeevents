import { z } from "zod";
import {
  DIETARY_OPTIONS,
  GENDER_OPTIONS,
  TSHIRT_SIZES,
  YEAR_OF_STUDY_OPTIONS,
} from "./config";

const phoneRegex = /^[+\d][\d\s-]{7,16}$/;

// Step 1: Personal
export const step1PersonalSchema = z.object({
  full_name: z.string().trim().min(2, "Full name must be at least 2 characters").max(100),
  phone: z.string().trim().regex(phoneRegex, "Enter a valid phone number"),
  whatsapp: z.string().trim().regex(phoneRegex, "Enter a valid WhatsApp number"),
  dob: z.string().min(1, "Date of birth is required").refine((val) => {
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return false;
    const age = (Date.now() - d.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
    return age >= 16 && age <= 40;
  }, "Volunteers must be between 16 and 40 years old"),
  gender: z.enum(GENDER_OPTIONS, { errorMap: () => ({ message: "Select a gender option" }) }),
  city: z.string().trim().min(2, "City is required").max(80),
});

// Step 2: College
export const step2CollegeSchema = z.object({
  college: z.string().trim().min(2, "College name is required").max(150),
  course: z.string().trim().min(2, "Course / major is required").max(120),
  year_of_study: z.enum(YEAR_OF_STUDY_OPTIONS, {
    errorMap: () => ({ message: "Select your year of study" }),
  }),
  roll_no: z.string().trim().min(2, "Roll / ID number is required").max(60),
  college_id_url: z.string().trim().min(1, "Please upload your College ID card"),
});

// Step 3: Event Preferences
export const step3PreferencesSchema = z.object({
  selected_day_ids: z
    .array(z.string().uuid())
    .min(1, "Select at least one day you are available to volunteer"),
  preferred_role_ids: z
    .array(z.string().uuid())
    .min(1, "Pick at least 1 preferred crew role")
    .max(3, "You can rank up to 3 preferred roles"),
  tshirt_size: z.enum(TSHIRT_SIZES, {
    errorMap: () => ({ message: "Select a crew t-shirt size" }),
  }),
  dietary: z.enum(DIETARY_OPTIONS, {
    errorMap: () => ({ message: "Select a dietary preference" }),
  }),
});

// Step 4: Experience & Emergency
export const step4ExperienceSchema = z.object({
  prior_experience: z.string().trim().max(1000).optional().default(""),
  skills: z.array(z.string().trim()).min(1, "Select at least one skill").max(8),
  why_volunteer: z
    .string()
    .trim()
    .min(20, "Tell us why you want to join the crew (min 20 characters)")
    .max(1200),
  medical_notes: z.string().trim().max(500).optional().default(""),
  emergency_name: z.string().trim().min(2, "Emergency contact name is required").max(100),
  emergency_phone: z.string().trim().regex(phoneRegex, "Enter a valid emergency phone number"),
  emergency_relation: z.string().trim().min(2, "Relationship is required").max(60),
  govt_id_url: z.string().trim().min(1, "Please upload a valid Govt ID"),
});

// Step 5: Terms & E-Signature
export const step5TermsSchema = z
  .object({
    full_name: z.string().trim(),
    terms_accepted: z.literal(true, {
      errorMap: () => ({ message: "You must accept the Volunteer Terms & Conditions" }),
    }),
    acknowledgement_accepted: z.literal(true, {
      errorMap: () => ({
        message: "You must acknowledge the conduct, punctuality, and selection policy",
      }),
    }),
    e_signature: z.string().trim().min(2, "Type your full name as an e-signature"),
  })
  .refine(
    (data) =>
      data.e_signature.trim().toLowerCase() === data.full_name.trim().toLowerCase(),
    {
      path: ["e_signature"],
      message: "E-signature must match your typed full name from Step 1",
    }
  );

export const fullApplicationSchema = step1PersonalSchema
  .merge(step2CollegeSchema)
  .merge(step3PreferencesSchema)
  .merge(step4ExperienceSchema)
  .merge(
    z.object({
      event_id: z.string().uuid(),
      email: z.string().email(),
      terms_accepted: z.literal(true),
      acknowledgement_accepted: z.literal(true),
      e_signature: z.string().trim().min(2),
    })
  )
  .refine(
    (data) =>
      data.e_signature.trim().toLowerCase() === data.full_name.trim().toLowerCase(),
    {
      path: ["e_signature"],
      message: "E-signature must match your full name",
    }
  );

export type FullApplicationInput = z.infer<typeof fullApplicationSchema>;

// Auth schemas
export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const signupSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required").max(100),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string().trim().regex(phoneRegex, "Enter a valid phone number"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Include at least one uppercase letter")
    .regex(/[0-9]/, "Include at least one number"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(8),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

// Admin Event builder schema
export const eventDayInputSchema = z.object({
  id: z.string().uuid().optional(),
  day_date: z.string().min(1, "Date is required"),
  label: z.string().trim().min(2, "Day label is required").max(80),
  start_time: z.string().min(1, "Start time is required"),
  end_time: z.string().min(1, "End time is required"),
  call_time: z.string().min(1, "Call time is required"),
});

export const eventRoleInputSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Role name is required").max(80),
  description: z.string().trim().min(4, "Role description is required").max(400),
  slots_total: z.coerce.number().int().min(1).max(500),
});

export const eventFormSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3, "Event title is required").max(120),
  slug: z
    .string()
    .trim()
    .min(3, "Slug is required")
    .max(100)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens"),
  type: z.enum(["concert", "comic_con", "other"]),
  tagline: z.string().trim().min(5, "Tagline is required").max(180),
  description: z.string().trim().min(20, "Description is required").max(4000),
  venue: z.string().trim().min(2, "Venue is required").max(150),
  city: z.string().trim().min(2, "City is required").max(80),
  venue_map_url: z.string().trim().url("Enter a valid URL").or(z.literal("")).default(""),
  perks: z.array(z.string().trim().min(1)).default([]),
  poster_url: z.string().trim().default(""),
  banner_url: z.string().trim().default(""),
  accent_color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Valid hex color required"),
  registration_deadline: z.string().min(1, "Registration deadline is required"),
  status: z.enum(["draft", "open", "closed", "completed"]),
  days: z.array(eventDayInputSchema).min(1, "Add at least one event day"),
  roles: z.array(eventRoleInputSchema).min(1, "Add at least one volunteer role"),
});

export type EventFormInput = z.infer<typeof eventFormSchema>;

export const adminReviewSchema = z.object({
  applicationId: z.string().uuid(),
  status: z.enum(["accepted", "waitlisted", "rejected", "pending"]),
  assigned_role_id: z.string().uuid().nullable().optional(),
  admin_notes: z.string().max(2000).optional().default(""),
  admin_message: z.string().max(1000).optional().default(""),
  day_statuses: z
    .array(
      z.object({
        event_day_id: z.string().uuid(),
        status: z.enum(["available", "confirmed", "declined"]),
      })
    )
    .optional()
    .default([]),
});
