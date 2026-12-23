import { z } from "zod";
import {
  CATEGORIES,
  COLORS,
  CONDITIONS,
  COUNTRIES,
  DISTRICTS,
  PRODUCT_CATEGORIES,
  PRODUCT_ORIGINS,
  REPORT_REASONS,
} from "./constants";
import { parsePrice } from "./market";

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

export const shippingSchema = z.object({
  destinationCountry: z.enum(ids(COUNTRIES), "Pasirinkite šalį"),
  recipientName: z.string().trim().min(2, "Įrašykite gavėjo vardą ir pavardę").max(100, "Daugiausia 100 simbolių"),
  addressLine: z.string().trim().min(5, "Įrašykite gatvę ir namo numerį").max(200, "Daugiausia 200 simbolių"),
  city: z.string().trim().min(2, "Įrašykite miestą").max(100, "Daugiausia 100 simbolių"),
  postalCode: z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9][A-Za-z0-9 -]{1,10}$/, "Neteisingas pašto kodas"),
  email: z.string().trim().email("Neteisingas el. pašto adresas").max(255),
  phone: z
    .string()
    .trim()
    .max(30, "Per ilgas numeris")
    .regex(/^[+\d][\d\s()-]{5,}$/, "Įrašykite telefono numerį – jo reikia kurjeriui"),
  note: z.string().trim().max(500, "Daugiausia 500 simbolių"),
  consent: z.literal(true, "Reikalingas jūsų sutikimas"),
});

export const productSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Įrašykite bent 3 simbolius")
    .max(80, "Daugiausia 80 simbolių")
    .refine((v) => !containsContactDetails(v), NO_CONTACTS),
  description: z
    .string()
    .trim()
    .min(10, "Aprašykite bent 10 simbolių")
    .max(1500, "Daugiausia 1500 simbolių")
    .refine((v) => !containsContactDetails(v), NO_CONTACTS),
  price: z.string().refine((v) => parsePrice(v) !== null, "Įrašykite kainą eurais, pvz., 25 arba 25,50"),
  category: z.enum(ids(PRODUCT_CATEGORIES), "Pasirinkite kategoriją"),
  condition: z.enum(ids(CONDITIONS), "Pasirinkite būklę"),
  district: z.enum(ids(DISTRICTS), "Pasirinkite rajoną"),
  origin: z.enum(ids(PRODUCT_ORIGINS), "Pasirinkite, kam priklauso daiktas"),
  ownershipProof: z.string().trim().max(300, "Daugiausia 300 simbolių"),
  declared: z.literal(true, "Be šio patvirtinimo parduoti negalima"),
});

export const checkoutSchema = z.object({
  buyerName: z.string().trim().min(2, "Įrašykite vardą").max(80, "Daugiausia 80 simbolių"),
  buyerEmail: z.string().trim().email("Neteisingas el. pašto adresas").max(255),
  buyerPhone: phone,
  delivery: z.enum(["pickup", "parcel"], "Pasirinkite atsiėmimo būdą"),
  note: z.string().trim().max(500, "Daugiausia 500 simbolių"),
});

export const chatSchema = z.object({
  body: z.string().trim().min(1, "Parašykite žinutę").max(1000, "Daugiausia 1000 simbolių"),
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
