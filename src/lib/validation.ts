import { z } from "zod";
import { coachAvailabilityOptions, coachRoles, interestOptions, valuesOf } from "./interest-options";
import { campDayOptions, campWeeks, holidayOptions, holidayPeriods, sessionTerms } from "../data/calendar";
import { sessionAbilities, sessionAgeGroups, sessionGenders } from "../data/partners";

const phone = z
  .string()
  .trim()
  .min(7, "Please enter a valid phone number")
  .max(20)
  .regex(/^[+\d][\d\s()-]+$/, "Please enter a valid phone number");

const dob = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Please enter a date of birth")
  .refine((v) => {
    const d = new Date(v);
    const years = (Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000);
    return !Number.isNaN(d.getTime()) && years >= 3 && years <= 18;
  }, "Please check the date of birth");

export const experienceSchema = z.enum(["new", "some", "regular", "performance"]);
export const interestSchema = z.enum(["batting", "seam", "spin", "all-round", "not-sure"]);
export const genderSchema = z.enum(["boy", "girl", "unspecified"]);

export const profileSchema = z.object({
  parentName: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(200),
  mobile: phone,
  playerName: z.string().trim().min(2, "Please enter your child's name").max(100),
  dateOfBirth: dob,
  gender: genderSchema,
  experience: experienceSchema,
  interest: interestSchema,
  clubOrSchool: z.string().trim().max(120).optional(),
  playingProfile: z.string().trim().max(1000).optional(),
  heardAbout: z.string().trim().max(200).optional(),
  emergencyContactName: z.string().trim().min(2, "Please enter an emergency contact").max(100),
  emergencyContactPhone: phone,
  medicalNotes: z.string().trim().max(2000).optional(),
  photoConsent: z.boolean().default(false),
  safeguardingConsent: z.literal(true, {
    errorMap: () => ({ message: "Please confirm you have read the safeguarding and welfare information" }),
  }),
  termsConsent: z.literal(true, {
    errorMap: () => ({ message: "Please accept the terms and conditions" }),
  }),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const createBookingSchema = z.object({
  playerId: z.string().uuid(),
  parentId: z.string().uuid(),
  sessionId: z.string().min(1),
  isTrial: z.boolean().default(true),
});

export const waitlistSchema = z.object({
  sessionId: z.string().min(1),
  parentName: z.string().trim().min(2, "Please enter your name").max(100),
  playerName: z.string().trim().min(2, "Please enter your child's name").max(100),
  dateOfBirth: dob,
  email: z.string().trim().email("Please enter a valid email").max(200),
  mobile: phone,
});

export const campInterestSchema = z.object({
  camps: z.array(z.string().min(1).max(60)).min(1, "Please choose at least one camp").max(10),
  parentName: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(200),
  mobile: z.string().trim().max(20).optional(),
  childName: z.string().trim().min(2, "Please enter your child's name").max(100),
  childAge: z.coerce.number({ invalid_type_error: "Please enter your child's age" }).int().min(4, "Camps are for ages 4–15").max(15, "Camps are for ages 4–15"),
  interest: interestSchema,
  notes: z.string().trim().max(1000).optional(),
  contactConsent: z.literal(true, { errorMap: () => ({ message: "Please confirm we can email you about camps" }) }),
  // Honeypot
  company: z.string().max(0).optional(),
});

const multi = (options: readonly string[]) => z.array(z.enum(options as unknown as [string, ...string[]])).max(options.length).default([]);
const optionalText = (max: number) => z.string().trim().max(max).optional().transform((v) => v || undefined);

const childSchema = z.object({
  firstName: z.string().trim().min(1, "Please enter your child's first name").max(60),
  dateOfBirth: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Please enter a date of birth")
    .refine((v) => {
      const years = (Date.now() - new Date(v).getTime()) / (365.25 * 24 * 3600 * 1000);
      return years >= 3 && years <= 17;
    }, "Please check the date of birth"),
  school: optionalText(120),
  club: optionalText(120),
  girlsOnly: z.enum(valuesOf("girlsOnly"), { errorMap: () => ({ message: "Please choose an option" }) }),
  level: z.enum(valuesOf("level"), { errorMap: () => ({ message: "Please choose a level" }) }),
  mainRole: z.enum(valuesOf("mainRole"), { errorMap: () => ({ message: "Please choose a role" }) }),
  wants: multi(interestOptions.wants),
  formats: multi(interestOptions.formats),
  sessionLengths: multi(interestOptions.sessionLengths),
  availability: multi(interestOptions.availability),
  availabilityNotes: optionalText(500),
  earlyRisersSlots: multi(interestOptions.earlyRisersSlots),
  frequency: z.enum(valuesOf("frequency"), { errorMap: () => ({ message: "Please choose an option" }) }),
  holidays: z
    .object(Object.fromEntries(holidayPeriods.map((p) => [p.id, multi(holidayOptions).optional()])))
    .default({})
    // Keep only periods with at least one choice
    .transform((h) => Object.fromEntries(Object.entries(h).filter(([, v]) => v && v.length)) as Record<string, string[]>),
  holidayNotes: optionalText(500),
  otherInterests: multi(interestOptions.otherInterests),
  /** No longer asked (fees are termly in advance); kept for older registrations */
  paymentPreference: z.enum(valuesOf("paymentPreference")).optional(),
});

export const interestRegistrationSchema = z.object({
  parentName: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(200),
  mobile: phone,
  postcode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/, "Please enter a valid UK postcode"),
  heardAbout: z.enum(interestOptions.heardAbout as unknown as [string, ...string[]]).optional(),
  children: z.array(childSchema).min(1, "Please add at least one child").max(8),
  contactConsent: z.literal(true, { errorMap: () => ({ message: "Please confirm we can contact you about HillRisers sessions" }) }),
  marketingConsent: z.boolean().default(false),
  // Honeypot
  company: z.string().max(0).optional(),
});
export type InterestRegistrationInput = z.infer<typeof interestRegistrationSchema>;

export const coachInterestSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(200),
  phone,
  roles: z.array(z.enum(coachRoles as unknown as [string, ...string[]])).min(1, "Please choose at least one role"),
  specialism: optionalText(200),
  qualifications: z.string().trim().min(2, "Please tell us your coaching qualifications").max(500),
  playingBackground: optionalText(1000),
  coachingExperience: z.string().trim().min(10, "Please tell us about your coaching experience").max(2000),
  coachingPhilosophy: z.string().trim().min(10, "Please tell us about your coaching philosophy").max(2000),
  strengths: z.string().trim().min(5, "Please tell us your strengths as a coach").max(2000),
  weaknesses: z.string().trim().min(5, "Please tell us what you're working on as a coach").max(2000),
  availability: z
    .object({
      coachFor: z.enum(["both", "weekly", "camps"]).default("both"),
      saturday: multi(coachAvailabilityOptions.saturdayHours),
      sunday: multi(coachAvailabilityOptions.sundayHours),
      weekdayBlocks: multi(coachAvailabilityOptions.weekdayBlocks),
      notes: optionalText(500),
      terms: z.array(z.enum(sessionTerms.map((t) => t.label) as [string, ...string[]])).max(3),
      summerNotes: optionalText(500),
      holidayWeekly: z.enum(["yes", "some", "no"]).optional(),
      camps: z
        .object(Object.fromEntries(campWeeks.map((w) => [w.id, multi(campDayOptions).optional()])))
        .default({})
        .transform((c) => Object.fromEntries(Object.entries(c).filter(([, v]) => v && v.length)) as Record<string, string[]>),
      campNotes: optionalText(500),
    })
    // Weekly coaches need terms and weekly times; camps-only coaches need at least one camp week
    .superRefine((a, ctx) => {
      if (a.coachFor !== "camps") {
        if (!a.terms.length) ctx.addIssue({ code: "custom", path: ["terms"], message: "Please tick the terms you could coach" });
        if (a.saturday.length + a.sunday.length + a.weekdayBlocks.length === 0)
          ctx.addIssue({ code: "custom", path: ["termTime"], message: "Please tick when you could coach each week" });
      }
      if (a.coachFor === "camps" && !Object.keys(a.camps).length)
        ctx.addIssue({ code: "custom", path: ["campWeeks"], message: "Please tick the camp weeks you could coach" });
    }),
  dbsStatus: z.string().trim().min(2, "Please tell us your DBS status").max(200),
  safeguardingStatus: z.string().trim().min(2, "Please tell us your safeguarding training status").max(200),
  firstAid: z.boolean().default(false),
  message: optionalText(2000),
  company: z.string().max(0).optional(),
});

export const enquirySchema = z.object({
  parentName: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(200),
  mobile: z.string().trim().max(20).optional(),
  childAge: z.coerce.number().int().min(3).max(18).optional(),
  message: z.string().trim().min(2, "Please tell us a little about your child").max(3000),
  source: z.string().max(60).default("website"),
  // Honeypot — bots fill this in
  company: z.string().max(0).optional(),
});

export function fieldErrors(err: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = issue.path.join(".") || "_";
    out[key] ??= issue.message;
  }
  return out;
}

/* ── Delivery partner portal ────────────────────────────────────────────── */

export const partnerRegistrationSchema = z.object({
  orgName: optionalText(120),
  contactName: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(200),
  phone,
  type: z.string().trim().min(2, "Please choose an option").max(40),
  password: z.string().min(10, "Please choose a password of at least 10 characters").max(200),
  website: optionalText(200),
  about: optionalText(1000),
  agreeTerms: z.literal(true, { errorMap: () => ({ message: "Please accept the partner terms" }) }),
  company: z.string().max(0).optional(),
});

export const partnerEnquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().email("Please enter a valid email").max(200),
  phone: optionalText(30),
  orgName: optionalText(120),
  message: z.string().trim().min(5, "Please tell us a little about what you're looking for").max(2000),
  company: z.string().max(0).optional(),
});

export const customerSchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2, "Please enter a name").max(120),
  contactName: optionalText(100),
  email: z.string().trim().email("Please enter a valid email").max(200),
  address: optionalText(300),
});

export const draftInvoiceSchema = z.object({
  id: z.string().uuid().optional(),
  customerId: z.string().uuid({ message: "Choose a customer" }),
  lines: z
    .array(
      z.object({
        description: z.string().trim().min(1, "Add a description").max(200),
        quantity: z.number().positive("Quantity must be more than 0").max(10000),
        unitPence: z.number().int().min(0).max(100_000_000),
      }),
    )
    .min(1, "Add at least one line")
    .max(50),
  notes: optionalText(1000),
  dueDays: z.number().int().min(0).max(120),
  dueOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

/** Admin: a booking for any weeks of a block (down to one session), for an existing or new partner */
export const adminBookingSchema = z
  .object({
    partnerId: z.string().uuid().optional(),
    newPartner: z
      .object({
        contactName: z.string().trim().min(2, "Please enter a name").max(100),
        orgName: optionalText(120),
        email: z.string().trim().email("Please enter a valid email").max(200),
        phone: optionalText(30),
      })
      .optional(),
    blockId: z.string().min(1).max(60),
    day: z.enum(["Wednesday", "Thursday", "Saturday", "Sunday"]),
    starts: z.array(z.string().regex(/^\d{2}:\d{2}$/)).min(1, "Choose at least one time").max(12),
    nets: z.array(z.number().int().min(1).max(3)).min(1, "Choose at least one net").max(3),
    dates: z.array(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).min(1, "Choose at least one week").max(52),
    bowlingMachine: z.boolean().default(false),
    machineCoach: optionalText(100),
    ageGroup: z.enum(sessionAgeGroups).optional(),
    ability: z.enum(sessionAbilities).optional(),
    gender: z.enum(sessionGenders).optional(),
    terms: z.enum(["termly", "monthly"]).default("termly"),
    sendInvoice: z.boolean().default(false),
    /** Invoiced outside the booking system (e.g. from the Invoices page): the nets are booked straight away */
    invoicedSeparately: z.boolean().default(false),
  })
  .superRefine((v, ctx) => {
    if (!v.partnerId && !v.newPartner) ctx.addIssue({ code: "custom", path: ["partnerId"], message: "Choose a partner or add a new one" });
  });

export const partnerLoginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email").max(200),
  password: z.string().min(1, "Please enter your password").max(200),
});

export const partnerPasswordSchema = z.object({
  password: z.string().min(10, "Please choose a password of at least 10 characters").max(200),
});

export const partnerCheckoutSchema = z
  .object({
    blockId: z.string().min(1).max(60),
    items: z
      .array(
        z.object({
          slotKey: z.string().min(1).max(80),
          bowlingMachine: z.boolean().default(false),
          ageGroup: z.enum(sessionAgeGroups, { errorMap: () => ({ message: "Choose an age group" }) }),
          ability: z.enum(sessionAbilities, { errorMap: () => ({ message: "Choose an ability" }) }),
          gender: z.enum(sessionGenders, { errorMap: () => ({ message: "Choose a gender" }) }),
        }),
      )
      .min(1, "Please choose at least one slot")
      .max(60),
    machineCoach: optionalText(100),
    terms: z.enum(["termly", "monthly"], { errorMap: () => ({ message: "Please choose monthly or termly" }) }),
    ownBalls: z.boolean().default(false),
    agreeTerms: z.boolean().default(false),
  })
  // All checks in one pass, so every missing item is shown at once
  .superRefine((v, ctx) => {
    if (!v.agreeTerms) ctx.addIssue({ code: "custom", path: ["agreeTerms"], message: "Please accept the partner terms" });
    if (!v.items.some((i) => i.bowlingMachine)) return;
    if (!v.machineCoach || v.machineCoach.length < 2)
      ctx.addIssue({ code: "custom", path: ["machineCoach"], message: "Please name the Level 2 coach who will operate the bowling machine" });
    if (!v.ownBalls) ctx.addIssue({ code: "custom", path: ["ownBalls"], message: "Please confirm you will supply your own balls" });
  });
