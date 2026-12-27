import { z } from "zod";
export const id = z.string().uuid();
export const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(v + "T00:00:00Z");
    return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === v;
  });
export const time = z.string().regex(/^([01]\d|2[0-3]):(00|30)$/);
export const leadStage = z.enum([
  "new",
  "contact_pending",
  "contacted",
  "scheduled",
  "completed",
  "decision",
  "converted",
  "not_converted",
]);
export const appointmentStatus = z.enum([
  "pending",
  "confirmed",
  "completed",
  "rescheduled",
  "cancelled",
  "no_show",
]);
export const appointmentType = z.enum([
  "initial",
  "online",
  "in_person",
  "follow_up",
]);
export function normalizeDigits(value: string) {
  return value.replace(/[٠-٩۰-۹]/g, (d) =>
    String(
      "٠١٢٣٤٥٦٧٨٩".indexOf(d) >= 0
        ? "٠١٢٣٤٥٦٧٨٩".indexOf(d)
        : "۰۱۲۳۴۵۶۷۸۹".indexOf(d),
    ),
  );
}
export const inquirySchema = z.object({
  fullName: z.string().trim().min(3).max(100),
  phone: z
    .string()
    .trim()
    .transform(normalizeDigits)
    .refine(
      (v) =>
        /^\+?[\d\s()-]{8,24}$/.test(v) &&
        v.replace(/\D/g, "").length >= 8 &&
        v.replace(/\D/g, "").length <= 15,
    ),
  contact: z.enum(["phone", "whatsapp"]),
  city: z.string().trim().min(2).max(80),
  country: z.string().trim().min(2).max(80),
  date,
  time,
  type: appointmentType,
  message: z.string().trim().max(1200).default(""),
  consent: z.literal(true),
});
