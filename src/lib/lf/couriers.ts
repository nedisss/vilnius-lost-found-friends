import type { CountryId } from "./constants";
import type { CourierConfirmation, TrackingEvent } from "./types";

/**
 * Courier integration point. Nothing is connected yet: every courier below needs its own
 * business account and API keys. To connect one, write an adapter whose methods call a server
 * function (API keys must stay on the server) and register it in ADAPTERS. Until then the app
 * shows no prices, books nothing and tracks nothing.
 */
export const COURIERS = [
  { id: "dhl", name: "DHL Express" },
  { id: "dpd", name: "DPD" },
  { id: "ups", name: "UPS" },
  { id: "kiti", name: "Kiti kurjeriai (pvz., Omniva, LP Express, FedEx)" },
] as const;
export type CourierId = (typeof COURIERS)[number]["id"];

export interface QuoteRequest {
  fromCountry: "LT";
  toCountry: CountryId;
}

export interface CourierQuote {
  providerId: CourierId;
  service: string;
  priceCents: number;
  minDays: number;
  maxDays: number;
}

export interface CourierAdapter {
  quote(request: QuoteRequest): Promise<CourierQuote[]>;
  /** Resolves only when the courier itself has accepted the shipment. */
  book(requestId: string, quote: CourierQuote): Promise<CourierConfirmation>;
  track(trackingNumber: string): Promise<TrackingEvent[]>;
}

const ADAPTERS: Partial<Record<CourierId, CourierAdapter>> = {};

export function courierAdapter(id: string): CourierAdapter | undefined {
  return COURIERS.some((c) => c.id === id) ? ADAPTERS[id as CourierId] : undefined;
}
export function isCourierConnected(id: string): boolean {
  return courierAdapter(id) !== undefined;
}
export function connectedCouriers(): CourierId[] {
  return COURIERS.map((c) => c.id).filter(isCourierConnected);
}
export function courierName(id: string): string {
  return COURIERS.find((c) => c.id === id)?.name ?? id;
}

/** Real prices and delivery times from every connected courier; empty while none is connected. */
export async function fetchQuotes(request: QuoteRequest): Promise<CourierQuote[]> {
  const lists = await Promise.all(connectedCouriers().map((id) => courierAdapter(id)?.quote(request) ?? []));
  return lists.flat().sort((a, b) => a.priceCents - b.priceCents);
}
