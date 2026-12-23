import { createFileRoute } from "@tanstack/react-router";
import { Check, EyeOff, Lock, RotateCcw, ShieldAlert, Trash2, Undo2, X } from "lucide-react";
import { toast } from "sonner";

import { ColorDot, ListingImage, StatusBadge, TypeBadge } from "@/components/lf/bits";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { categoryLabel, districtLabel, reportReasonLabel } from "@/lib/lf/constants";
import { formatDate } from "@/lib/lf/format";
import { deleteListing, resetDemoData, resolveReport, setListingStatus, useAppState } from "@/lib/lf/store";
import type { Listing, ListingPrivate } from "@/lib/lf/types";
import { containsContactDetails } from "@/lib/lf/validation";
import { cn } from "@/lib/utils";

const TABS = ["laukia", "pranesimai", "visi", "zinutes"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/admin")({
  validateSearch: (search: Record<string, unknown>): { tab?: Tab } => {
    const tab = TABS.find((t) => t === search["tab"]);
    return tab ? { tab } : {};
  },
  head: () => ({
    meta: [
      { title: "Moderavimas – Lost&Found AI" },
      { name: "description", content: "Lost&Found AI skelbimų moderavimo skydelis." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Moderavimas – Lost&Found AI" },
      { property: "og:description", content: "Lost&Found AI skelbimų moderavimo skydelis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

function ConfirmDelete({ listing }: { listing: Listing }) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive">
          <Trash2 aria-hidden="true" />
          Ištrinti
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Ištrinti skelbimą?</AlertDialogTitle>
          <AlertDialogDescription>„{listing.title}“ ir su juo susijusios žinutės bei pranešimai bus pašalinti negrįžtamai.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Atšaukti</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              deleteListing(listing.id);
              toast.success("Skelbimas ištrintas");
            }}
          >
            Ištrinti
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function AdminListing({ listing, priv }: { listing: Listing; priv: ListingPrivate | undefined }) {
  const leak = containsContactDetails(`${listing.title} ${listing.description}`);
  return (
    <article className="rounded-2xl border bg-card p-4 shadow-soft" data-testid="admin-listing">
      <div className="grid grid-cols-[5rem_minmax(0,1fr)] gap-4 sm:grid-cols-[7rem_minmax(0,1fr)]">
        <div className="aspect-square overflow-hidden rounded-xl">
          <ListingImage listing={listing} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <TypeBadge type={listing.type} />
            <StatusBadge status={listing.status} />
          </div>
          <h3 className="mt-2 text-lg font-semibold leading-snug">{listing.title}</h3>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
            <span>{categoryLabel(listing.category)}</span>
            <ColorDot color={listing.color} />
            <span>{districtLabel(listing.district)}</span>
            <span>{formatDate(listing.date)}</span>
          </p>
        </div>
      </div>
      <p className="mt-3 text-sm">{listing.description}</p>
      {leak ? (
        <p className="mt-3 flex items-center gap-2 rounded-xl bg-lost-soft p-3 text-sm font-medium text-lost-ink">
          <ShieldAlert className="size-4 shrink-0" aria-hidden="true" />
          Viešame tekste gali būti kontaktinių duomenų.
        </p>
      ) : null}
      {priv ? (
        <dl className="mt-3 rounded-xl bg-secondary p-3 text-sm">
          <dt className="flex items-center gap-1.5 font-semibold">
            <Lock className="size-3.5" aria-hidden="true" />
            Privatūs duomenys (mato tik moderatoriai)
          </dt>
          <dd className="mt-1.5 space-y-0.5 text-muted-foreground">
            <p>
              {priv.contactName} · {priv.contactEmail}
              {priv.contactPhone ? ` · ${priv.contactPhone}` : ""}
            </p>
            {priv.exactLocation ? <p>Tiksli vieta: {priv.exactLocation}</p> : null}
          </dd>
        </dl>
      ) : null}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {listing.status === "pending" ? (
          <>
            <Button
              size="sm"
              variant="found"
              onClick={() => {
                setListingStatus(listing.id, "approved");
                toast.success("Skelbimas patvirtintas");
              }}
            >
              <Check aria-hidden="true" />
              Patvirtinti
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setListingStatus(listing.id, "rejected");
                toast.success("Skelbimas atmestas");
              }}
            >
              <X aria-hidden="true" />
              Atmesti
            </Button>
          </>
        ) : null}
        {listing.status === "approved" ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setListingStatus(listing.id, "rejected");
              toast.success("Skelbimas paslėptas");
            }}
          >
            <EyeOff aria-hidden="true" />
            Paslėpti
          </Button>
        ) : null}
        {listing.status === "rejected" || listing.status === "resolved" ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setListingStatus(listing.id, "approved");
              toast.success("Skelbimas vėl paskelbtas");
            }}
          >
            <Undo2 aria-hidden="true" />
            Paskelbti iš naujo
          </Button>
        ) : null}
        <ConfirmDelete listing={listing} />
      </div>
    </article>
  );
}

function AdminPage() {
  const { tab = "laukia" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const { listings, privateDetails, messages, reports } = useAppState();

  const privOf = (id: string) => privateDetails.find((p) => p.listingId === id);
  const pending = listings.filter((l) => l.status === "pending");
  const openReports = reports.filter((r) => !r.resolved);
  const sortedReports = [...reports].sort((a, b) => Number(a.resolved) - Number(b.resolved) || b.createdAt.localeCompare(a.createdAt));

  const stats = [
    { label: "Laukia patvirtinimo", value: pending.length },
    { label: "Paskelbti skelbimai", value: listings.filter((l) => l.status === "approved").length },
    { label: "Neperžiūrėti pranešimai", value: openReports.length },
    { label: "Žinutės", value: messages.length },
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">Moderavimas</h1>
          <p className="mt-2 text-muted-foreground">Skelbimų tvirtinimas, pranešimai apie pažeidimus ir žinutės.</p>
        </div>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline">
              <RotateCcw aria-hidden="true" />
              Atkurti demo duomenis
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Atkurti demo duomenis?</AlertDialogTitle>
              <AlertDialogDescription>Visi šioje naršyklėje sukurti skelbimai, žinutės ir pakeitimai bus pašalinti.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Atšaukti</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  resetDemoData();
                  toast.success("Demo duomenys atkurti");
                }}
              >
                Atkurti
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      <p className="mt-5 flex gap-2.5 rounded-2xl bg-warning-soft p-4 text-sm text-warning-ink">
        <ShieldAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        Demonstracinis režimas: šis skydelis dar neapsaugotas prisijungimu, o duomenys saugomi tik šioje naršyklėje.
      </p>

      <dl className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border bg-card p-4 shadow-soft">
            <dt className="text-sm text-muted-foreground">{s.label}</dt>
            <dd className="mt-1 font-display text-3xl font-bold">{s.value}</dd>
          </div>
        ))}
      </dl>

      <Tabs
        value={tab}
        onValueChange={(v) => {
          const next = TABS.find((t) => t === v);
          void navigate({ to: ".", search: next && next !== "laukia" ? { tab: next } : {}, replace: true });
        }}
        className="mt-6"
      >
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-full p-1 sm:w-auto">
          <TabsTrigger value="laukia" className="rounded-full px-4 py-2">
            Laukia ({pending.length})
          </TabsTrigger>
          <TabsTrigger value="pranesimai" className="rounded-full px-4 py-2">
            Pranešimai ({openReports.length})
          </TabsTrigger>
          <TabsTrigger value="visi" className="rounded-full px-4 py-2">
            Visi skelbimai ({listings.length})
          </TabsTrigger>
          <TabsTrigger value="zinutes" className="rounded-full px-4 py-2">
            Žinutės ({messages.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="laukia" className="mt-6">
          {pending.length > 0 ? (
            <div className="grid gap-4 lg:grid-cols-2">
              {pending.map((l) => (
                <AdminListing key={l.id} listing={l} priv={privOf(l.id)} />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">Visi skelbimai peržiūrėti.</p>
          )}
        </TabsContent>

        <TabsContent value="pranesimai" className="mt-6">
          {sortedReports.length > 0 ? (
            <ul className="grid gap-4 lg:grid-cols-2">
              {sortedReports.map((r) => {
                const listing = listings.find((l) => l.id === r.listingId);
                return (
                  <li key={r.id} className={cn("rounded-2xl border bg-card p-5 shadow-soft", r.resolved && "opacity-60")} data-testid="admin-report">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="font-semibold">{reportReasonLabel(r.reason)}</p>
                      <p className="shrink-0 text-xs text-muted-foreground">{formatDate(r.createdAt)}</p>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">Skelbimas: {listing ? `„${listing.title}“` : "ištrintas"}</p>
                    {r.details ? <p className="mt-3 text-sm">{r.details}</p> : null}
                    {r.resolved ? (
                      <p className="mt-4 text-sm font-medium text-found-ink">Peržiūrėta</p>
                    ) : (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {listing && listing.status !== "rejected" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setListingStatus(listing.id, "rejected");
                              resolveReport(r.id);
                              toast.success("Skelbimas paslėptas");
                            }}
                          >
                            <EyeOff aria-hidden="true" />
                            Paslėpti skelbimą
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          variant="found"
                          onClick={() => {
                            resolveReport(r.id);
                            toast.success("Pranešimas pažymėtas kaip peržiūrėtas");
                          }}
                        >
                          <Check aria-hidden="true" />
                          Palikti skelbimą
                        </Button>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">Pranešimų nėra.</p>
          )}
        </TabsContent>

        <TabsContent value="visi" className="mt-6">
          <div className="grid gap-4 lg:grid-cols-2">
            {listings.map((l) => (
              <AdminListing key={l.id} listing={l} priv={privOf(l.id)} />
            ))}
          </div>
        </TabsContent>

        <TabsContent value="zinutes" className="mt-6">
          {messages.length > 0 ? (
            <ul className="grid gap-4 lg:grid-cols-2">
              {messages.map((m) => {
                const listing = listings.find((l) => l.id === m.listingId);
                return (
                  <li key={m.id} className="rounded-2xl border bg-card p-5 shadow-soft">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="font-semibold">
                        {m.senderName} <span className="font-normal text-muted-foreground">· {m.senderEmail}</span>
                      </p>
                      <p className="shrink-0 text-xs text-muted-foreground">{formatDate(m.createdAt)}</p>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">Dėl: {listing ? `„${listing.title}“` : "ištrinto skelbimo"}</p>
                    <p className="mt-3 text-sm">{m.body}</p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-2xl border border-dashed p-8 text-center text-muted-foreground">Žinučių nėra.</p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
