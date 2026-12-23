import type { CategoryId, ColorId, DistrictId, ReportReasonId } from "./constants";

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

export interface AppState {
  listings: Listing[];
  privateDetails: ListingPrivate[];
  messages: Message[];
  reports: Report[];
}
