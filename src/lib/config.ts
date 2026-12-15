export const APP_CONFIG = {
  name: "Vibe Events",
  tagline: "Volunteer operations for live concerts and comic conventions.",
  description:
    "Editorial event-crew management connecting university students with live concerts, comic conventions, and touring productions.",
  contactEmail: "crew@vibeevents.example",
  supportCity: "Hyderabad & Touring Venues",
  maxUploadBytes: 5 * 1024 * 1024, // 5MB
  allowedIdMimeTypes: ["image/jpeg", "image/png", "application/pdf"] as const,
  allowedPosterMimeTypes: [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/svg+xml",
  ] as const,
  qrSecretSalt: "vibeevents-pass-v1",
} as const;

export const VOLUNTEER_SKILLS = [
  "Crowd Control",
  "Stage Management",
  "Ticketing",
  "Guest Relations",
  "Cosplay Repair",
  "Photography",
  "Reels & Editing",
  "Social Media",
  "First Aid",
  "Audio/AV",
  "Logistics",
  "Multilingual",
  "Public Speaking",
  "Design",
  "Troubleshooting",
] as const;

export const TSHIRT_SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;

export const YEAR_OF_STUDY_OPTIONS = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year",
  "5th Year",
  "Postgrad",
] as const;

export const GENDER_OPTIONS = [
  "Female",
  "Male",
  "Non-binary",
  "Prefer not to say",
] as const;

export const DIETARY_OPTIONS = [
  "None",
  "Vegetarian",
  "Vegan",
  "Halal",
  "Jain",
  "Gluten-free",
] as const;
