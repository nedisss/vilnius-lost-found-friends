import { Clock, EyeOff, CheckCircle2, XCircle } from "lucide-react";

import { cn } from "@/lib/utils";
import { colorLabel, colorSwatch } from "@/lib/lf/constants";
import { LEVEL_LABEL, type MatchLevel } from "@/lib/lf/matching";
import type { Listing, ListingStatus, ListingType } from "@/lib/lf/types";
import { CategoryIcon } from "./CategoryIcon";

export function TypeBadge({ type, className }: { type: ListingType; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        type === "lost" ? "bg-lost-soft text-lost-ink" : "bg-found-soft text-found-ink",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", type === "lost" ? "bg-lost" : "bg-found")} />
      {type === "lost" ? "Pamesta" : "Rasta"}
    </span>
  );
}

const STATUS: Record<ListingStatus, { label: string; className: string; Icon: typeof Clock }> = {
  pending: { label: "Laukia patvirtinimo", className: "bg-warning-soft text-warning-ink", Icon: Clock },
  approved: { label: "Paskelbta", className: "bg-found-soft text-found-ink", Icon: CheckCircle2 },
  rejected: { label: "Atmesta", className: "bg-lost-soft text-lost-ink", Icon: XCircle },
  resolved: { label: "Grąžinta savininkui", className: "bg-secondary text-secondary-foreground", Icon: EyeOff },
};

export function StatusBadge({ status, className }: { status: ListingStatus; className?: string }) {
  const s = STATUS[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold",
        s.className,
        className,
      )}
    >
      <s.Icon className="size-3.5" aria-hidden="true" />
      {s.label}
    </span>
  );
}

export function ColorDot({ color, withLabel = true }: { color: string; withLabel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className="inline-block size-3.5 shrink-0 rounded-full border border-foreground/20"
        style={{ background: colorSwatch(color) }}
        aria-hidden="true"
      />
      {withLabel ? colorLabel(color) : <span className="sr-only">{colorLabel(color)}</span>}
    </span>
  );
}

/** Photo, or a tinted tile with the category icon when the listing has none. */
export function ListingImage({
  listing,
  className,
  priority = false,
}: {
  listing: Pick<Listing, "photo" | "category" | "type" | "title">;
  className?: string;
  priority?: boolean;
}) {
  if (listing.photo) {
    return (
      <img
        src={listing.photo}
        alt={listing.title}
        loading={priority ? "eager" : "lazy"}
        {...(priority ? { fetchPriority: "high" as const } : {})}
        className={cn("size-full object-cover", className)}
      />
    );
  }
  return (
    <div
      className={cn(
        "flex size-full items-center justify-center",
        listing.type === "lost" ? "bg-lost-soft text-lost-ink" : "bg-found-soft text-found-ink",
        className,
      )}
    >
      <CategoryIcon category={listing.category} className="size-1/3 opacity-70" />
    </div>
  );
}

const LEVEL_CLASS: Record<MatchLevel, { bar: string; chip: string }> = {
  high: { bar: "bg-found", chip: "bg-found-soft text-found-ink" },
  medium: { bar: "bg-lime", chip: "bg-accent text-accent-foreground" },
  low: { bar: "bg-muted-foreground/50", chip: "bg-muted text-muted-foreground" },
};

export function ConfidenceMeter({ confidence, level }: { confidence: number; level: MatchLevel }) {
  const c = LEVEL_CLASS[level];
  return (
    <div>
      <div className="flex items-center justify-between gap-2">
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", c.chip)}>{LEVEL_LABEL[level]}</span>
        <span className="font-display text-lg font-semibold tabular-nums">~{confidence} %</span>
      </div>
      <div
        className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
        role="meter"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={confidence}
        aria-label="Galimo atitikmens tikimybė"
      >
        <div className={cn("h-full rounded-full", c.bar)} style={{ width: `${confidence}%` }} />
      </div>
    </div>
  );
}

export function FieldError({ message }: { message?: string | undefined }) {
  if (!message) return null;
  return <p className="mt-1.5 text-sm font-medium text-destructive">{message}</p>;
}
