import { useMemo, useSyncExternalStore } from "react";

import { CURRENT_USER_ID, DEMO_STATE } from "./demo-data";
import type { AppState, Listing, ListingPrivate, ListingStatus, Message, Report } from "./types";
import type { CategoryId, ColorId, DistrictId, ReportReasonId } from "./constants";

/**
 * Demo data layer. Everything the UI reads or writes goes through this file, so swapping
 * the browser storage below for database tables later touches only this module.
 * Table mapping: listings (public), listing_private (owner + moderators only),
 * messages (listing owner + moderators only), reports (moderators only).
 */

const STORAGE_KEY = "lostfound-demo-v1";

let state: AppState = DEMO_STATE;
let loaded = false;
const listeners = new Set<() => void>();

function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) state = JSON.parse(raw) as AppState;
  } catch {
    state = DEMO_STATE;
  }
}

function commit(next: AppState) {
  state = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage full or unavailable: the change still lives for this visit.
  }
  for (const l of listeners) l();
}

function subscribe(listener: () => void) {
  ensureLoaded();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot() {
  ensureLoaded();
  return state;
}

export function useAppState(): AppState {
  return useSyncExternalStore(subscribe, getSnapshot, () => DEMO_STATE);
}

export function isMine(listing: Listing): boolean {
  return listing.ownerId === CURRENT_USER_ID;
}

/** What a visitor may see: approved listings, plus their own in any state. */
export function isVisible(listing: Listing): boolean {
  return listing.status === "approved" || isMine(listing);
}

/** Listings shown on public pages. Never includes private details. */
export function usePublicListings(): Listing[] {
  const { listings } = useAppState();
  return useMemo(
    () => listings.filter(isVisible).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [listings],
  );
}

export interface NewListing {
  type: Listing["type"];
  title: string;
  category: CategoryId;
  color: ColorId;
  description: string;
  district: DistrictId;
  date: string;
  photo?: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  exactLocation?: string;
}

function newId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

/** New listings wait for a moderator before others can see them. */
export function createListing(input: NewListing): string {
  const id = newId(input.type === "lost" ? "l" : "f");
  const listing: Listing = {
    id,
    type: input.type,
    title: input.title,
    category: input.category,
    color: input.color,
    description: input.description,
    district: input.district,
    date: input.date,
    status: "pending",
    ownerId: CURRENT_USER_ID,
    createdAt: new Date().toISOString(),
    ...(input.photo ? { photo: input.photo } : {}),
  };
  const priv: ListingPrivate = {
    listingId: id,
    contactName: input.contactName,
    contactEmail: input.contactEmail,
    ...(input.contactPhone ? { contactPhone: input.contactPhone } : {}),
    ...(input.exactLocation ? { exactLocation: input.exactLocation } : {}),
  };
  const s = getSnapshot();
  commit({ ...s, listings: [listing, ...s.listings], privateDetails: [priv, ...s.privateDetails] });
  return id;
}

export function setListingStatus(id: string, status: ListingStatus) {
  const s = getSnapshot();
  commit({ ...s, listings: s.listings.map((l) => (l.id === id ? { ...l, status } : l)) });
}

export function deleteListing(id: string) {
  const s = getSnapshot();
  commit({
    listings: s.listings.filter((l) => l.id !== id),
    privateDetails: s.privateDetails.filter((p) => p.listingId !== id),
    messages: s.messages.filter((m) => m.listingId !== id),
    reports: s.reports.filter((r) => r.listingId !== id),
  });
}

export function sendMessage(input: Omit<Message, "id" | "createdAt">) {
  const s = getSnapshot();
  const message: Message = { ...input, id: newId("m"), createdAt: new Date().toISOString() };
  commit({ ...s, messages: [message, ...s.messages] });
}

export function createReport(input: { listingId: string; reason: ReportReasonId; details?: string }) {
  const s = getSnapshot();
  const report: Report = {
    id: newId("r"),
    listingId: input.listingId,
    reason: input.reason,
    createdAt: new Date().toISOString(),
    resolved: false,
    ...(input.details ? { details: input.details } : {}),
  };
  commit({ ...s, reports: [report, ...s.reports] });
}

export function resolveReport(id: string) {
  const s = getSnapshot();
  commit({ ...s, reports: s.reports.map((r) => (r.id === id ? { ...r, resolved: true } : r)) });
}

export function resetDemoData() {
  commit(DEMO_STATE);
}
