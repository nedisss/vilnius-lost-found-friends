import { z } from "zod";
import { CATEGORIES, COLORS, DISTRICTS, REPORT_REASONS } from "./constants";

const ids = <T extends readonly { id: string }[]>(items: T) => items.map((i) => i.id) as [string, ...string[]];

// Public texts must not carry contact details: people reach each other only through the form.
const PHONE = /(\+?\d[\d\s().-]{6,}\d)/;
const EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
export function containsContactDetails(text: string): boolean {
  return PHONE.test(text) || EMAIL.test(text);
}
const NO_CONTACTS = "Nerašykite telefono ar el. pašto – kontaktai viešai nerodomi.";

const phone = z
  .string()
  .trim()
  .max(30, "Per ilgas numeris")
  .regex(/^[+\d][\d\s()-]{5,}$/, "Neteisingas telefono numeris")
  .or(z.literal(""));

export const listingSchema = z.object({
  type: z.enum(["lost", "found"]),
  title: z
    .string()
    .trim()
    .min(3, "Įrašykite bent 3 simbolius")
    .max(80, "Daugiausia 80 simbolių")
    .refine((v) => !containsContactDetails(v), NO_CONTACTS),
  category: z.enum(ids(CATEGORIES), "Pasirinkite kategoriją"),
  color: z.enum(ids(COLORS), "Pasirinkite spalvą"),
  description: z
    .string()
    .trim()
    .min(10, "Aprašykite bent 10 simbolių")
    .max(800, "Daugiausia 800 simbolių")
    .refine((v) => !containsContactDetails(v), NO_CONTACTS),
  district: z.enum(ids(DISTRICTS), "Pasirinkite rajoną"),
  exactLocation: z.string().trim().max(200, "Daugiausia 200 simbolių"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pasirinkite datą"),
  contactName: z.string().trim().min(2, "Įrašykite vardą").max(80, "Daugiausia 80 simbolių"),
  contactEmail: z.string().trim().email("Neteisingas el. pašto adresas").max(255),
  contactPhone: phone,
});
export type ListingInput = z.infer<typeof listingSchema>;

export const messageSchema = z.object({
  senderName: z.string().trim().min(2, "Įrašykite vardą").max(80, "Daugiausia 80 simbolių"),
  senderEmail: z.string().trim().email("Neteisingas el. pašto adresas").max(255),
  senderPhone: phone,
  body: z.string().trim().min(10, "Parašykite bent 10 simbolių").max(1000, "Daugiausia 1000 simbolių"),
  consent: z.literal(true, "Reikalingas jūsų sutikimas"),
});
export type MessageInput = z.infer<typeof messageSchema>;

export const reportSchema = z.object({
  reason: z.enum(ids(REPORT_REASONS), "Pasirinkite priežastį"),
  details: z.string().trim().max(500, "Daugiausia 500 simbolių"),
});

/** First error message per field, for showing under inputs. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
