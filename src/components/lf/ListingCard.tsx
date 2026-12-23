import { Link } from "@tanstack/react-router";
import { CalendarDays, MapPin } from "lucide-react";

import { categoryLabel, districtLabel } from "@/lib/lf/constants";
import { formatDate } from "@/lib/lf/format";
import { isMine } from "@/lib/lf/store";
import type { Listing } from "@/lib/lf/types";
import { ColorDot, ListingImage, StatusBadge, TypeBadge } from "./bits";

export function ListingCard({ listing, priority = false }: { listing: Listing; priority?: boolean }) {
  return (
    <Link
      to="/skelbimai/$id"
      params={{ id: listing.id }}
      className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <div className="relative aspect-4/3 overflow-hidden">
        <ListingImage listing={listing} priority={priority} className="transition duration-300 group-hover:scale-[1.03]" />
        <TypeBadge type={listing.type} className="absolute left-3 top-3 shadow-sm" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-2 p-4">
        {isMine(listing) && listing.status !== "approved" ? <StatusBadge status={listing.status} className="self-start" /> : null}
        <h3 className="line-clamp-2 text-base font-semibold leading-snug">{listing.title}</h3>
        <p className="text-sm text-muted-foreground">{categoryLabel(listing.category)}</p>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-sm text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden="true" />
            {districtLabel(listing.district)}
          </span>
          <span className="inline-flex items-center gap-1">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            {formatDate(listing.date)}
          </span>
          <ColorDot color={listing.color} />
        </div>
      </div>
    </Link>
  );
}
