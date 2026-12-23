import type { ProductOriginId } from "./constants";
import type { Order, PaymentConfirmation } from "./types";

/** No payment provider is connected yet, so no order can become paid. */
export function isPaymentConnected(_providerId?: string): boolean {
  return false;
}

/** 4550 -> "45,50 €", 4500 -> "45 €". Written by hand so server and browser render the same text. */
export function formatPrice(cents: number): string {
  const euros = Math.floor(cents / 100);
  const rest = cents % 100;
  const whole = String(euros).replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  return rest === 0 ? `${whole} €` : `${whole},${String(rest).padStart(2, "0")} €`;
}

/** "45,5" or "45.50" -> 4550; null when it is not a positive price. */
export function parsePrice(text: string): number | null {
  const t = text.trim().replace(",", ".");
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return null;
  const cents = Math.round(Number(t) * 100);
  return cents > 0 ? cents : null;
}

function plain(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const FOUND_WORDS = /(^|[^a-z])(rast[a-z]{1,3}|radau|radome|radin[a-z]{1,3}|atrast[a-z]{1,3})([^a-z]|$)/;

export function mentionsFoundItem(text: string): boolean {
  return FOUND_WORDS.test(plain(text));
}

export type SellCheck = { ok: true } | { ok: false; field: "origin" | "ownershipProof" | "description"; message: string };

/**
 * Found property may be sold only by someone who has legally become its owner (or acts for the
 * owner) and says how; such a product is always reviewed by a moderator before it is shown.
 */
export function checkSellable(input: {
  origin: ProductOriginId | "";
  title: string;
  description: string;
  ownershipProof?: string;
}): SellCheck {
  if (!input.origin) return { ok: false, field: "origin", message: "Pasirinkite, kam priklauso daiktas" };
  const proof = (input.ownershipProof ?? "").trim();
  if (input.origin === "found_legal") {
    return proof.length >= 10
      ? { ok: true }
      : {
          ok: false,
          field: "ownershipProof",
          message: "Nurodykite dokumentą, kuriuo įgijote nuosavybę (pvz., institucijos sprendimą ar aukciono kvitą)",
        };
  }
  if (mentionsFoundItem(`${input.title} ${input.description}`)) {
    return {
      ok: false,
      field: "description",
      message:
        "Atrodo, kad tai rastas daiktas. Rastų daiktų parduoti negalima – paskelbkite jį skiltyje „Radau“ arba nurodykite, kad nuosavybę įgijote teisėtai.",
    };
  }
  return { ok: true };
}

/** The only way an order becomes "paid": a confirmation from a connected payment provider. */
export function confirmPayment(
  order: Order,
  confirmation: PaymentConfirmation | undefined,
  isConnected: (providerId: string) => boolean = isPaymentConnected,
): Order {
  if (order.status !== "requested") return order;
  if (!confirmation || !confirmation.reference.trim() || !isConnected(confirmation.providerId)) return order;
  return { ...order, status: "paid", payment: confirmation };
}
