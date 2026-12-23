import { isCourierConnected } from "./couriers";
import type { CourierConfirmation, ShipmentStatus, ShippingRequest } from "./types";

export const SHIPMENT_STATUS_LABEL: Record<ShipmentStatus, string> = {
  requested: "Užklausa pateikta – siunta dar neužsakyta",
  booked: "Kurjeris patvirtino siuntą",
  in_transit: "Siunta kelyje",
  delivered: "Pristatyta",
  cancelled: "Užklausa atšaukta",
};

/**
 * The only way a request becomes "booked": a confirmation with a tracking number from a
 * courier that is really connected. Anything else leaves the request untouched.
 */
export function confirmBooking(
  request: ShippingRequest,
  confirmation: CourierConfirmation | undefined,
  isConnected: (providerId: string) => boolean = isCourierConnected,
): ShippingRequest {
  if (request.status !== "requested") return request;
  if (!confirmation || !confirmation.trackingNumber.trim() || !isConnected(confirmation.providerId)) return request;
  return {
    ...request,
    status: "booked",
    courier: confirmation,
    events: [...request.events, { at: confirmation.confirmedAt, label: "Kurjeris patvirtino siuntą" }],
  };
}

export function isBooked(request: ShippingRequest): boolean {
  return request.courier !== undefined && request.status !== "requested" && request.status !== "cancelled";
}

const ORDER: ShipmentStatus[] = ["requested", "booked", "in_transit", "delivered"];

export function shipmentSteps(request: ShippingRequest): { label: string; hint: string; done: boolean }[] {
  const reached = ORDER.indexOf(request.status);
  return [
    { label: "Užklausa pateikta", hint: "Radėjas mato užklausą ir gali jums parašyti." },
    { label: "Kurjeris patvirtino siuntą", hint: "Tik tada siunta laikoma užsakyta ir gauna sekimo numerį." },
    { label: "Siunta kelyje", hint: "Būsena atnaujinama pagal kurjerio duomenis." },
    { label: "Pristatyta", hint: "Kurjeris patvirtina pristatymą." },
  ].map((s, i) => ({ ...s, done: reached >= i }));
}
