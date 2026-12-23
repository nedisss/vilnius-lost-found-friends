import { useMemo, useSyncExternalStore } from "react";

import { CURRENT_USER_ID, DEMO_STATE } from "./demo-data";
import { confirmBooking } from "./shipping";
import type {
  AppState,
  Conversation,
  CourierConfirmation,
  Listing,
  ListingPrivate,
  ListingStatus,
  Message,
  Order,
  Product,
  ProductStatus,
  Report,
  ShippingPrivate,
  ShippingRequest,
} from "./types";
import type {
  CategoryId,
  ColorId,
  ConditionId,
  CountryId,
  DistrictId,
  ProductCategoryId,
  ProductOriginId,
  ReportReasonId,
} from "./constants";

/**
 * Demo data layer. Everything the UI reads or writes goes through this file, so swapping
 * the browser storage below for database tables later touches only this module.
 * Table mapping: listings (public), listing_private (owner + moderators only),
 * messages (listing owner + moderators only), reports (moderators only),
 * shipping_requests + shipping_private (requester, finder's side without the address, moderators),
 * conversations + chat_messages (participants only), products (public), product_private
 * (seller + moderators), sellers (public), orders + order_private (buyer, seller, moderators).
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
    // Older saved data lacks the newer collections: fill those from the demo set.
    if (raw) state = { ...DEMO_STATE, ...(JSON.parse(raw) as Partial<AppState>) };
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
  const requestIds = new Set(s.shippingRequests.filter((r) => r.listingId === id).map((r) => r.id));
  const conversationIds = new Set(s.conversations.filter((c) => c.kind === "return" && requestIds.has(c.refId)).map((c) => c.id));
  commit({
    ...s,
    shippingRequests: s.shippingRequests.filter((r) => !requestIds.has(r.id)),
    shippingPrivate: s.shippingPrivate.filter((p) => !requestIds.has(p.requestId)),
    conversations: s.conversations.filter((c) => !conversationIds.has(c.id)),
    chatMessages: s.chatMessages.filter((m) => !conversationIds.has(m.conversationId)),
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

// ---- Private conversations ----

export function isMe(userId: string): boolean {
  return userId === CURRENT_USER_ID;
}

/** Conversations the current user takes part in, newest activity first. */
export function useMyConversations(): Conversation[] {
  const { conversations, chatMessages } = useAppState();
  return useMemo(() => {
    const last = (c: Conversation) =>
      chatMessages.reduce((max, m) => (m.conversationId === c.id && m.createdAt > max ? m.createdAt : max), c.createdAt);
    return conversations
      .filter((c) => c.participantIds.includes(CURRENT_USER_ID))
      .sort((a, b) => last(b).localeCompare(last(a)));
  }, [conversations, chatMessages]);
}

/** Finds the current user's conversation about an item, or starts one. */
export function openConversation(kind: Conversation["kind"], refId: string, otherId: string): string {
  const s = getSnapshot();
  const existing = s.conversations.find(
    (c) => c.kind === kind && c.refId === refId && c.participantIds.includes(CURRENT_USER_ID) && c.participantIds.includes(otherId),
  );
  if (existing) return existing.id;
  const conversation: Conversation = {
    id: newId("c"),
    kind,
    refId,
    participantIds: [CURRENT_USER_ID, otherId],
    createdAt: new Date().toISOString(),
  };
  commit({ ...s, conversations: [conversation, ...s.conversations] });
  return conversation.id;
}

export function sendChatMessage(conversationId: string, body: string) {
  const s = getSnapshot();
  const conversation = s.conversations.find((c) => c.id === conversationId);
  if (!conversation || !conversation.participantIds.includes(CURRENT_USER_ID)) return;
  commit({
    ...s,
    chatMessages: [
      ...s.chatMessages,
      { id: newId("cm"), conversationId, senderId: CURRENT_USER_ID, body, createdAt: new Date().toISOString() },
    ],
  });
}

// ---- International item return ----

export interface NewShippingRequest extends Omit<ShippingPrivate, "requestId"> {
  listingId: string;
  destinationCountry: CountryId;
  note?: string;
}

/**
 * Stores a request and opens a private conversation with the finder. Nothing is booked here:
 * the status stays "requested" until a courier confirms (see confirmBooking in shipping.ts).
 */
export function createShippingRequest(input: NewShippingRequest): string | null {
  const s = getSnapshot();
  const listing = s.listings.find((l) => l.id === input.listingId);
  if (!listing || listing.type !== "found" || listing.status !== "approved" || isMine(listing)) return null;
  const id = newId("s");
  const now = new Date().toISOString();
  const { listingId, destinationCountry, note, ...address } = input;
  const request: ShippingRequest = {
    id,
    listingId,
    requesterId: CURRENT_USER_ID,
    destinationCountry,
    status: "requested",
    createdAt: now,
    events: [{ at: now, label: "Užklausa pateikta" }],
    ...(note ? { note } : {}),
  };
  const conversation: Conversation = {
    id: newId("c"),
    kind: "return",
    refId: id,
    participantIds: [CURRENT_USER_ID, listing.ownerId],
    createdAt: now,
  };
  commit({
    ...s,
    shippingRequests: [request, ...s.shippingRequests],
    shippingPrivate: [{ requestId: id, ...address }, ...s.shippingPrivate],
    conversations: [conversation, ...s.conversations],
  });
  return id;
}

/** Only a request that no courier has confirmed can be withdrawn here. */
export function cancelShippingRequest(id: string) {
  const s = getSnapshot();
  commit({
    ...s,
    shippingRequests: s.shippingRequests.map((r) =>
      r.id === id && r.status === "requested"
        ? { ...r, status: "cancelled", events: [...r.events, { at: new Date().toISOString(), label: "Užklausa atšaukta" }] }
        : r,
    ),
  });
}

// ---- Second-hand marketplace ----

export function isMyProduct(product: Product): boolean {
  return product.sellerId === CURRENT_USER_ID;
}

/** Products a visitor may see: approved and sold ones, plus their own in any state. */
export function useMarketProducts(): Product[] {
  const { products } = useAppState();
  return useMemo(
    () =>
      products
        .filter((p) => p.status === "approved" || p.status === "sold" || isMyProduct(p))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [products],
  );
}

export interface NewProduct {
  title: string;
  description: string;
  priceCents: number;
  category: ProductCategoryId;
  condition: ConditionId;
  district: DistrictId;
  photos: string[];
  origin: ProductOriginId;
  ownershipProof?: string;
}

/** New products wait for a moderator, who also sees the ownership declaration. */
export function createProduct(input: NewProduct): string {
  const id = newId("t");
  const { origin, ownershipProof, ...pub } = input;
  const product: Product = { ...pub, id, sellerId: CURRENT_USER_ID, status: "pending", createdAt: new Date().toISOString() };
  const s = getSnapshot();
  commit({
    ...s,
    products: [product, ...s.products],
    productPrivate: [{ productId: id, origin, ...(ownershipProof ? { ownershipProof } : {}) }, ...s.productPrivate],
  });
  return id;
}

export function setProductStatus(id: string, status: ProductStatus) {
  const s = getSnapshot();
  commit({ ...s, products: s.products.map((p) => (p.id === id ? { ...p, status } : p)) });
}

export function deleteProduct(id: string) {
  const s = getSnapshot();
  const conversationIds = new Set(s.conversations.filter((c) => c.kind === "market" && c.refId === id).map((c) => c.id));
  const orderIds = new Set(s.orders.filter((o) => o.productId === id).map((o) => o.id));
  commit({
    ...s,
    products: s.products.filter((p) => p.id !== id),
    productPrivate: s.productPrivate.filter((p) => p.productId !== id),
    conversations: s.conversations.filter((c) => !conversationIds.has(c.id)),
    chatMessages: s.chatMessages.filter((m) => !conversationIds.has(m.conversationId)),
    orders: s.orders.filter((o) => !orderIds.has(o.id)),
    orderPrivate: s.orderPrivate.filter((o) => !orderIds.has(o.orderId)),
  });
}

export interface NewOrder {
  productId: string;
  delivery: Order["delivery"];
  buyerName: string;
  buyerEmail: string;
  buyerPhone?: string;
  note?: string;
}

/**
 * Stores a purchase request and tells the seller in a private conversation. No money moves:
 * the order stays "requested" until a payment provider confirms (see confirmPayment in market.ts).
 */
export function createOrder(input: NewOrder): { orderId: string; conversationId: string } | null {
  const s0 = getSnapshot();
  const product = s0.products.find((p) => p.id === input.productId);
  if (!product || product.status !== "approved" || isMyProduct(product)) return null;
  const conversationId = openConversation("market", product.id, product.sellerId);
  const s = getSnapshot();
  const orderId = newId("o");
  const now = new Date().toISOString();
  const order: Order = {
    id: orderId,
    productId: product.id,
    buyerId: CURRENT_USER_ID,
    delivery: input.delivery,
    amountCents: product.priceCents,
    status: "requested",
    createdAt: now,
  };
  const body =
    `Noriu pirkti „${product.title}“. ` +
    (input.delivery === "pickup" ? "Atsiimčiau pats (-i)." : "Norėčiau, kad išsiųstumėte.") +
    (input.note ? ` ${input.note}` : "") +
    " Mokėjimas dar neatliktas.";
  commit({
    ...s,
    orders: [order, ...s.orders],
    orderPrivate: [
      {
        orderId,
        buyerName: input.buyerName,
        buyerEmail: input.buyerEmail,
        ...(input.buyerPhone ? { buyerPhone: input.buyerPhone } : {}),
        ...(input.note ? { note: input.note } : {}),
      },
      ...s.orderPrivate,
    ],
    chatMessages: [...s.chatMessages, { id: newId("cm"), conversationId, senderId: CURRENT_USER_ID, body, createdAt: now }],
  });
  return { orderId, conversationId };
}

export function cancelOrder(id: string) {
  const s = getSnapshot();
  commit({ ...s, orders: s.orders.map((o) => (o.id === id && o.status === "requested" ? { ...o, status: "cancelled" } : o)) });
}

/** Records a courier's confirmation; confirmBooking ignores anything that is not a real one. */
export function applyCourierConfirmation(id: string, confirmation: CourierConfirmation) {
  const s = getSnapshot();
  commit({ ...s, shippingRequests: s.shippingRequests.map((r) => (r.id === id ? confirmBooking(r, confirmation) : r)) });
}
