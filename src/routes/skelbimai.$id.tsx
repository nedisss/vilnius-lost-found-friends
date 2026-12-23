import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, CalendarDays, CheckCircle2, Link2, Lock, MapPin, Palette, Sparkles, Tag, Trash2 } from "lucide-react";
import { useMemo } from "react";
import { toast } from "sonner";

import { ColorDot, ListingImage, StatusBadge, TypeBadge } from "@/components/lf/bits";
import { ContactDialog } from "@/components/lf/ContactDialog";
import { MatchCard } from "@/components/lf/MatchCard";
import { ReportDialog } from "@/components/lf/ReportDialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { categoryLabel, districtLabel } from "@/lib/lf/constants";
import { formatDate } from "@/lib/lf/format";
import { matchesForListing } from "@/lib/lf/matching";
import { deleteListing, isMine, setListingStatus, usePublicListings } from "@/lib/lf/store";

const TITLE = "Skelbimas – Lost&Found AI";
const DESCRIPTION = "Pamesto ar rasto daikto skelbimas Vilniuje. Susisiekite su autoriumi saugiai per formą.";

export const Route = createFileRoute("/skelbimai/$id")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ListingPage,
});

function ListingPage() {
  const { id } = Route.useParams();
  const listings = usePublicListings();
  const navigate = useNavigate();
  const listing = listings.find((l) => l.id === id);
  const matches = useMemo(
    () => (listing ? matchesForListing(listing, listings.filter((l) => l.status === "approved" || l.id === listing.id)) : []),
    [listing, listings],
  );

  if (!listing) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-bold">Skelbimas nerastas</h1>
        <p className="mt-2 text-muted-foreground">Jis galėjo būti pašalintas arba dar nepatvirtintas moderatoriaus.</p>
        <Button asChild className="mt-6">
          <Link to="/skelbimai">Visi skelbimai</Link>
        </Button>
      </div>
    );
  }

  const mine = isMine(listing);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Nuoroda nukopijuota");
    } catch {
      toast.error("Nepavyko nukopijuoti nuorodos");
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link to="/skelbimai" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Visi skelbimai
      </Link>

      <div className="mt-4 grid gap-6 md:grid-cols-2 md:gap-10">
        <div className="aspect-4/3 overflow-hidden rounded-3xl border shadow-soft md:aspect-square">
          <ListingImage listing={listing} priority />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <TypeBadge type={listing.type} />
            {mine || listing.status !== "approved" ? <StatusBadge status={listing.status} /> : null}
            {mine ? <span className="rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-accent-foreground">Jūsų skelbimas</span> : null}
          </div>
          <h1 className="mt-3 text-3xl font-extrabold leading-tight sm:text-4xl">{listing.title}</h1>

          <dl className="mt-5 grid grid-cols-2 gap-3 text-sm">
            {[
              { Icon: Tag, label: "Kategorija", value: categoryLabel(listing.category) },
              { Icon: Palette, label: "Spalva", value: <ColorDot color={listing.color} /> },
              { Icon: MapPin, label: "Apytikslė vieta", value: `Vilnius, ${districtLabel(listing.district)}` },
              { Icon: CalendarDays, label: listing.type === "lost" ? "Pamesta" : "Rasta", value: formatDate(listing.date) },
            ].map((f) => (
              <div key={f.label} className="rounded-2xl border bg-card p-3.5">
                <dt className="flex items-center gap-1.5 text-muted-foreground">
                  <f.Icon className="size-3.5" aria-hidden="true" />
                  {f.label}
                </dt>
                <dd className="mt-1 font-semibold">{f.value}</dd>
              </div>
            ))}
          </dl>

          <h2 className="mt-6 text-lg font-semibold">Aprašymas</h2>
          <p className="mt-1.5 whitespace-pre-line text-muted-foreground">{listing.description}</p>

          <div className="mt-6 flex gap-2.5 rounded-2xl bg-secondary p-4 text-sm text-secondary-foreground">
            <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>Tiksli vieta ir autoriaus kontaktai viešai nerodomi. Susisiekti galima tik per žinučių formą.</p>
          </div>

          <div className="mt-5 space-y-3">
            {mine ? (
              <div className="grid gap-2 sm:grid-cols-2">
                {listing.status !== "resolved" ? (
                  <Button
                    size="lg"
                    variant="found"
                    onClick={() => {
                      setListingStatus(listing.id, "resolved");
                      toast.success("Puiku! Skelbimas pažymėtas kaip išspręstas.");
                    }}
                  >
                    <CheckCircle2 aria-hidden="true" />
                    Daiktas grąžintas
                  </Button>
                ) : null}
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button size="lg" variant="outline">
                      <Trash2 aria-hidden="true" />
                      Ištrinti skelbimą
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Ištrinti šį skelbimą?</AlertDialogTitle>
                      <AlertDialogDescription>Skelbimas ir su juo susijusios žinutės bus pašalinti.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Atšaukti</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => {
                          deleteListing(listing.id);
                          toast.success("Skelbimas ištrintas");
                          void navigate({ to: "/atitikmenys" });
                        }}
                      >
                        Ištrinti
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            ) : (
              <>
                <ContactDialog listing={listing} />
                {listing.type === "found" && listing.status === "approved" ? (
                  <Button asChild size="lg" variant="outline" className="w-full">
                    <Link to="/siuntimas/naujas" search={{ listing: listing.id }}>
                      Siųsti į užsienį
                    </Link>
                  </Button>
                ) : null}
              </>
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button variant="ghost" size="sm" onClick={copyLink}>
                <Link2 aria-hidden="true" />
                Kopijuoti nuorodą
              </Button>
              {mine ? null : <ReportDialog listingId={listing.id} />}
            </div>
          </div>
        </div>
      </div>

      <section className="mt-12">
        <h2 className="flex items-center gap-2 text-2xl font-bold">
          <Sparkles className="size-5 text-found" aria-hidden="true" />
          Galimi atitikmenys
        </h2>
        <p className="mt-1 text-muted-foreground">Pasiūlymai pagal kategoriją, spalvą, aprašymą, rajoną ir datą. Tai nėra įrodymas.</p>
        {matches.length > 0 ? (
          <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {matches.slice(0, 3).map((m) => (
              <MatchCard key={`${m.lost.id}-${m.found.id}`} match={m} />
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-2xl border border-dashed p-6 text-center text-muted-foreground">
            Kol kas panašių skelbimų nėra. Atsiradus naujiems, pasiūlymai bus rodomi čia.
          </p>
        )}
      </section>
    </div>
  );
}
