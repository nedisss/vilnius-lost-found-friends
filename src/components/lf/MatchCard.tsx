import { Link } from "@tanstack/react-router";
import { ArrowLeftRight, Check, Minus } from "lucide-react";

import { districtLabel } from "@/lib/lf/constants";
import { formatDate } from "@/lib/lf/format";
import type { Match } from "@/lib/lf/matching";
import type { Listing } from "@/lib/lf/types";
import { cn } from "@/lib/utils";
import { ConfidenceMeter, ListingImage, TypeBadge } from "./bits";

function Side({ listing }: { listing: Listing }) {
  return (
    <Link
      to="/skelbimai/$id"
      params={{ id: listing.id }}
      className="group flex min-w-0 flex-1 flex-col gap-2 rounded-xl p-1.5 transition hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring"
    >
      <div className="aspect-4/3 overflow-hidden rounded-lg">
        <ListingImage listing={listing} />
      </div>
      <TypeBadge type={listing.type} className="self-start" />
      <p className="line-clamp-2 text-sm font-semibold leading-snug group-hover:underline">{listing.title}</p>
      <p className="text-xs text-muted-foreground">
        {districtLabel(listing.district)} · {formatDate(listing.date)}
      </p>
    </Link>
  );
}

export function MatchCard({ match }: { match: Match }) {
  return (
    <article className="rounded-2xl border bg-card p-4 shadow-soft" data-testid="match-card">
      <ConfidenceMeter confidence={match.confidence} level={match.level} />
      <div className="mt-4 flex items-start gap-1">
        <Side listing={match.lost} />
        <div className="mt-10 flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-secondary-foreground">
          <ArrowLeftRight className="size-4" aria-hidden="true" />
        </div>
        <Side listing={match.found} />
      </div>
      <ul className="mt-4 flex flex-wrap gap-1.5">
        {match.reasons.map((r) => {
          const strong = r.points >= r.max * 0.5;
          return (
            <li
              key={r.key}
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
                strong ? "bg-found-soft text-found-ink" : "bg-muted text-muted-foreground",
              )}
            >
              {strong ? <Check className="size-3" aria-hidden="true" /> : <Minus className="size-3" aria-hidden="true" />}
              {r.label}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-muted-foreground">
        Tai tik pasiūlymas, ne įrodymas. Prieš grąžindami daiktą įsitikinkite, kad jis tikrai priklauso šiam žmogui.
      </p>
    </article>
  );
}
