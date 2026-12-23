import { DISTRICTS } from "./constants";
import { daysBetween } from "./format";
import type { Listing } from "./types";

/**
 * Suggests possible pairs of lost and found listings.
 * A score is a hint for people to check, never proof that two listings are the same item,
 * so it never reaches 100.
 */

export const MAX_CONFIDENCE = 95;
export const MIN_CONFIDENCE = 40;

export type MatchLevel = "high" | "medium" | "low";
export type ReasonKey = "category" | "color" | "description" | "location" | "date";

export interface MatchReason {
  key: ReasonKey;
  label: string;
  points: number;
  max: number;
}

export interface Match {
  lost: Listing;
  found: Listing;
  /** 40-95, a suggestion only. */
  confidence: number;
  level: MatchLevel;
  reasons: MatchReason[];
}

const SIMILAR_COLORS: ReadonlyArray<readonly [string, string]> = [
  ["juoda", "pilka"],
  ["pilka", "sidabrine"],
  ["balta", "sidabrine"],
  ["geltona", "auksine"],
  ["ruda", "auksine"],
  ["raudona", "rozine"],
  ["raudona", "oranzine"],
  ["geltona", "oranzine"],
  ["melyna", "violetine"],
];

const STOP_STEMS = new Set([
  "pames", "rasta", "rasti", "radau", "labai", "buvo", "kuris", "kuria", "galim",
  "vilni", "diena", "vakar", "prase", "prasa", "atsil", "grazi", "daikt", "savin",
  "iesko", "ieska", "sveik", "netol", "salia", "tikri", "mazda",
]);

function stems(text: string): Set<string> {
  const normalized = text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  const out = new Set<string>();
  for (const word of normalized.split(/[^a-z0-9]+/)) {
    if (word.length < 4) continue;
    const stem = word.slice(0, 5);
    if (!STOP_STEMS.has(stem)) out.add(stem);
  }
  return out;
}

function descriptionOverlap(a: Listing, b: Listing): number {
  const sa = stems(`${a.title} ${a.description}`);
  const sb = stems(`${b.title} ${b.description}`);
  if (sa.size === 0 || sb.size === 0) return 0;
  let shared = 0;
  for (const s of sa) if (sb.has(s)) shared += 1;
  return shared / ((sa.size + sb.size) / 2);
}

function zonesOf(district: string): readonly string[] {
  return DISTRICTS.find((d) => d.id === district)?.zones ?? [];
}

export function levelOf(confidence: number): MatchLevel {
  if (confidence >= 75) return "high";
  if (confidence >= 55) return "medium";
  return "low";
}

/** Scores one lost listing against one found listing; null when they cannot be the same item. */
export function scoreMatch(lost: Listing, found: Listing): Match | null {
  if (lost.type !== "lost" || found.type !== "found") return null;

  // Item type
  let categoryPoints: number;
  if (lost.category === found.category) categoryPoints = 30;
  else if (lost.category === "kita" || found.category === "kita") categoryPoints = 10;
  else return null;

  // Date: an item cannot be found before it was lost (one day of slack for uncertain memory).
  const days = daysBetween(lost.date, found.date);
  if (days < -1) return null;
  const datePoints = days <= 3 ? 10 : days <= 7 ? 7 : days <= 14 ? 4 : days <= 30 ? 2 : 0;

  // Colour
  let colorPoints = 0;
  if (lost.color === found.color) colorPoints = 20;
  else if (lost.color === "marga" || found.color === "marga") colorPoints = 8;
  else if (
    SIMILAR_COLORS.some(
      ([a, b]) => (a === lost.color && b === found.color) || (b === lost.color && a === found.color),
    )
  )
    colorPoints = 10;

  // Description
  const overlap = descriptionOverlap(lost, found);
  const descriptionPoints = Math.round(25 * Math.min(1, overlap / 0.75));

  // Approximate location
  let locationPoints = 0;
  if (lost.district === found.district) locationPoints = 15;
  else if (zonesOf(lost.district).some((z) => zonesOf(found.district).includes(z))) locationPoints = 8;

  const total = categoryPoints + colorPoints + descriptionPoints + locationPoints + datePoints;
  if (total < MIN_CONFIDENCE) return null;
  const confidence = Math.min(MAX_CONFIDENCE, total);

  const reasons: MatchReason[] = [
    {
      key: "category",
      label: categoryPoints === 30 ? "Ta pati kategorija" : "Kategorija gali sutapti",
      points: categoryPoints,
      max: 30,
    },
    {
      key: "color",
      label: colorPoints === 20 ? "Ta pati spalva" : colorPoints > 0 ? "Panaši spalva" : "Spalva skiriasi",
      points: colorPoints,
      max: 20,
    },
    {
      key: "description",
      label:
        descriptionPoints >= 18
          ? "Labai panašus aprašymas"
          : descriptionPoints >= 8
            ? "Iš dalies panašus aprašymas"
            : "Aprašymai mažai sutampa",
      points: descriptionPoints,
      max: 25,
    },
    {
      key: "location",
      label:
        locationPoints === 15 ? "Tas pats rajonas" : locationPoints > 0 ? "Gretimi rajonai" : "Skirtingi rajonai",
      points: locationPoints,
      max: 15,
    },
    {
      key: "date",
      label: datePoints >= 7 ? "Artimos datos" : datePoints > 0 ? "Datos ne per toli" : "Datos toli viena nuo kitos",
      points: datePoints,
      max: 10,
    },
  ];

  return { lost, found, confidence, level: levelOf(confidence), reasons };
}

/** All suggested pairs among the given listings, strongest first. */
export function findMatches(listings: readonly Listing[]): Match[] {
  const lost = listings.filter((l) => l.type === "lost");
  const found = listings.filter((l) => l.type === "found");
  const out: Match[] = [];
  for (const l of lost) {
    for (const f of found) {
      if (l.ownerId === f.ownerId) continue;
      const m = scoreMatch(l, f);
      if (m) out.push(m);
    }
  }
  return out.sort((a, b) => b.confidence - a.confidence);
}

export function matchesForListing(listing: Listing, listings: readonly Listing[]): Match[] {
  return findMatches(listings).filter((m) => m.lost.id === listing.id || m.found.id === listing.id);
}

export const LEVEL_LABEL: Record<MatchLevel, string> = {
  high: "Didelė tikimybė",
  medium: "Vidutinė tikimybė",
  low: "Maža tikimybė",
};
