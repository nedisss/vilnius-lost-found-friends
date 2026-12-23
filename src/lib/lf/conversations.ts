import { CURRENT_USER_ID } from "./demo-data";
import type { AppState, Conversation } from "./types";

export interface ConversationInfo {
  kindLabel: string;
  title: string;
  /** How the other person is named. Never a private name or contact. */
  other: string;
}

export function describeConversation(state: AppState, c: Conversation): ConversationInfo {
  if (c.kind === "return") {
    const request = state.shippingRequests.find((r) => r.id === c.refId);
    const listing = request ? state.listings.find((l) => l.id === request.listingId) : undefined;
    return {
      kindLabel: "Daikto grąžinimas",
      title: listing?.title ?? "Pašalintas skelbimas",
      other: request?.requesterId === CURRENT_USER_ID ? "Daikto radėjas" : "Daikto savininkas",
    };
  }
  const product = state.products.find((p) => p.id === c.refId);
  const seller = product ? state.sellers.find((s) => s.id === product.sellerId) : undefined;
  return {
    kindLabel: "Turgus",
    title: product?.title ?? "Pašalinta prekė",
    other: product && product.sellerId !== CURRENT_USER_ID ? (seller?.displayName ?? "Pardavėjas") : "Pirkėjas",
  };
}
