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

export type ListingType = "lost" | "found";
export type ListingStatus = "pending" | "approved" | "rejected" | "resolved";

/** Public part of a listing. Nothing here may identify a person or an exact place. */
export interface Listing {
  id: string;
  type: ListingType;
  category: CategoryId;
  title: string;
  description: string;
  color: ColorId;
  /** Approximate location: a district only. */
  district: DistrictId;
  /** Day the item was lost or found, YYYY-MM-DD. */
  date: string;
  photo?: string;
  status: ListingStatus;
  ownerId: string;
  createdAt: string;
}

/** Private part of a listing: only its owner and moderators may read it. */
export interface ListingPrivate {
  listingId: string;
  contactName: string;
  contactEmail: string;
  contactPhone?: string;
  exactLocation?: string;
}

/** A message sent to a listing's owner through the platform. */
export interface Message {
  id: string;
  listingId: string;
  senderName: string;
  senderEmail: string;
  senderPhone?: string;
  body: string;
  createdAt: string;
}

export interface Report {
  id: string;
  listingId: string;
  reason: ReportReasonId;
  details?: string;
  createdAt: string;
  resolved: boolean;
}

// ---- International item return ----

/** "booked" and later states are only ever set from a courier's own confirmation. */
export type ShipmentStatus = "requested" | "booked" | "in_transit" | "delivered" | "cancelled";

/** What a courier returns when it accepts a shipment. Without it nothing counts as booked. */
export interface CourierConfirmation {
  providerId: string;
  trackingNumber: string;
  confirmedAt: string;
}

export interface TrackingEvent {
  at: string;
  label: string;
}

/** Visible to the item's owner, the finder and moderators. Holds no address or contacts. */
export interface ShippingRequest {
  id: string;
  /** The found listing whose item should be sent. */
  listingId: string;
  requesterId: string;
  destinationCountry: CountryId;
  note?: string;
  status: ShipmentStatus;
  createdAt: string;
  courier?: CourierConfirmation;
  events: TrackingEvent[];
}

/** Delivery address and contacts: only the requester, the booked courier and moderators. */
export interface ShippingPrivate {
  requestId: string;
  recipientName: string;
  addressLine: string;
  city: string;
  postalCode: string;
  email: string;
  phone: string;
}

// ---- Private conversations (item returns and marketplace) ----

export interface Conversation {
  id: string;
  kind: "return" | "market";
  /** Shipping request id for "return", product id for "market". */
  refId: string;
  participantIds: string[];
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  body: string;
  createdAt: string;
}

// ---- Second-hand marketplace (never mixed with lost and found listings) ----

export type ProductStatus = "pending" | "approved" | "rejected" | "sold";

export interface Product {
  id: string;
  sellerId: string;
  title: string;
  description: string;
  priceCents: number;
  category: ProductCategoryId;
  condition: ConditionId;
  district: DistrictId;
  photos: string[];
  status: ProductStatus;
  createdAt: string;
}

/** The seller's ownership declaration: only the seller and moderators may read it. */
export interface ProductPrivate {
  productId: string;
  origin: ProductOriginId;
  ownershipProof?: string;
}

/** Public seller profile. Holds no contact details. */
export interface SellerProfile {
  id: string;
  displayName: string;
  district: DistrictId;
  about: string;
  joinedAt: string;
}

/** "paid" is only ever set from a payment provider's own confirmation. */
export type OrderStatus = "requested" | "paid" | "cancelled";

export interface PaymentConfirmation {
  providerId: string;
  reference: string;
  confirmedAt: string;
}

export interface Order {
  id: string;
  productId: string;
  buyerId: string;
  delivery: "pickup" | "parcel";
  amountCents: number;
  status: OrderStatus;
  createdAt: string;
  payment?: PaymentConfirmation;
}

export interface OrderPrivate {
  orderId: string;
  buyerName: string;
  buyerEmail: string;
  buyerPhone?: string;
  note?: string;
}

export interface AppState {
  listings: Listing[];
  privateDetails: ListingPrivate[];
  messages: Message[];
  reports: Report[];
  shippingRequests: ShippingRequest[];
  shippingPrivate: ShippingPrivate[];
  conversations: Conversation[];
  chatMessages: ChatMessage[];
  products: Product[];
  productPrivate: ProductPrivate[];
  sellers: SellerProfile[];
  orders: Order[];
  orderPrivate: OrderPrivate[];
}
