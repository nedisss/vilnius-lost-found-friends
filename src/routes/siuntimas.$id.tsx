import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Check, Lock, PackageSearch, Truck, XCircle } from "lucide-react";
import { toast } from "sonner";

import { ListingImage } from "@/components/lf/bits";
import { IntegrationNotice, Thread } from "@/components/lf/extras";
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
import { countryLabel } from "@/lib/lf/constants";
import { connectedCouriers, courierAdapter, courierName, fetchQuotes, type CourierQuote } from "@/lib/lf/couriers";
import { formatDate } from "@/lib/lf/format";
import { formatPrice } from "@/lib/lf/market";
import { pageMeta } from "@/lib/lf/meta";
import { SHIPMENT_STATUS_LABEL, isBooked, shipmentSteps } from "@/lib/lf/shipping";
import { applyCourierConfirmation, cancelShippingRequest, isMe, useAppState } from "@/lib/lf/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/siuntimas/$id")({
  head: () => ({
    meta: [
      ...pageMeta("Siuntimo užklausa – Lost&Found AI", "Rasto daikto siuntimo į užsienį būsena, kurjerio pasirinkimas ir pokalbis su radėju."),
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ShippingRequestPage,
});

function ShippingRequestPage() {
  const { id } = Route.useParams();
  const state = useAppState();
  const request = state.shippingRequests.find((r) => r.id === id);
  const mine = request ? isMe(request.requesterId) : false;
  const connected = connectedCouriers();
  const country = request?.destinationCountry;
  const quotes = useQuery({
    queryKey: ["courier-quotes", country],
    queryFn: () => (country ? fetchQuotes({ fromCountry: "LT", toCountry: country }) : []),
    enabled: connected.length > 0 && request?.status === "requested" && mine,
  });

  if (!request || !mine) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-bold">Siuntimo užklausa nerasta</h1>
        <p className="mt-2 text-muted-foreground">Ji galėjo būti pašalinta arba priklauso kitam naudotojui.</p>
        <Button asChild className="mt-6">
          <Link to="/siuntimas">Siuntimas į užsienį</Link>
        </Button>
      </div>
    );
  }

  const listing = state.listings.find((l) => l.id === request.listingId);
  const address = state.shippingPrivate.find((p) => p.requestId === request.id);
  const conversation = state.conversations.find((c) => c.kind === "return" && c.refId === request.id);
  const steps = shipmentSteps(request);
  const cancelled = request.status === "cancelled";
  const booked = isBooked(request);

  async function book(quote: CourierQuote) {
    if (!request) return;
    const adapter = courierAdapter(quote.providerId);
    if (!adapter) return;
    try {
      // The request becomes "booked" only from the courier's own confirmation.
      applyCourierConfirmation(request.id, await adapter.book(request.id, quote));
      toast.success("Kurjeris patvirtino siuntą");
    } catch {
      toast.error("Kurjeris siuntos nepatvirtino", { description: "Siunta neužsakyta. Pabandykite dar kartą arba rinkitės kitą kurjerį." });
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link to="/siuntimas" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Siuntimas į užsienį
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl font-extrabold sm:text-4xl">Siuntimo užklausa</h1>
          <p className="mt-1 text-muted-foreground">
            Kodas {request.id.toUpperCase()} · pateikta {formatDate(request.createdAt)}
          </p>
        </div>
        <p
          className={cn(
            "rounded-full px-3 py-1.5 text-sm font-semibold",
            cancelled ? "bg-lost-soft text-lost-ink" : booked ? "bg-found-soft text-found-ink" : "bg-warning-soft text-warning-ink",
          )}
          data-testid="shipment-status"
        >
          {SHIPMENT_STATUS_LABEL[request.status]}
        </p>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-6">
          <section className="grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-4 rounded-2xl border bg-card p-4 shadow-soft">
            <div className="aspect-square overflow-hidden rounded-xl">
              {listing ? <ListingImage listing={listing} /> : <div className="size-full bg-secondary" />}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold">{listing?.title ?? "Pašalintas skelbimas"}</p>
              <p className="text-sm text-muted-foreground">Lietuva → {countryLabel(request.destinationCountry)}</p>
              {listing ? (
                <Link to="/skelbimai/$id" params={{ id: listing.id }} className="text-sm font-semibold text-primary hover:underline">
                  Atidaryti skelbimą
                </Link>
              ) : null}
            </div>
          </section>

          {!cancelled ? (
            <section className="rounded-2xl border bg-card p-5 shadow-soft">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <PackageSearch className="size-5 text-found" aria-hidden="true" />
                Siuntos eiga
              </h2>
              <ol className="mt-4 space-y-4">
                {steps.map((s) => (
                  <li key={s.label} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3">
                    <span
                      className={cn(
                        "mt-0.5 flex size-6 items-center justify-center rounded-full border",
                        s.done ? "border-found bg-found text-primary-foreground" : "bg-muted text-muted-foreground",
                      )}
                    >
                      {s.done ? <Check className="size-3.5" aria-hidden="true" /> : null}
                    </span>
                    <div>
                      <p className={cn("font-semibold", !s.done && "text-muted-foreground")}>
                        {s.label}
                        <span className="sr-only">{s.done ? " – atlikta" : " – dar neatlikta"}</span>
                      </p>
                      <p className="text-sm text-muted-foreground">{s.hint}</p>
                    </div>
                  </li>
                ))}
              </ol>
              {request.courier ? (
                <p className="mt-4 rounded-xl bg-found-soft p-3 text-sm text-found-ink">
                  {courierName(request.courier.providerId)} · sekimo numeris <span className="font-semibold">{request.courier.trackingNumber}</span>
                </p>
              ) : (
                <p className="mt-4 rounded-xl bg-secondary p-3 text-sm text-secondary-foreground">
                  Sekimo numerio dar nėra: siunta neužsakyta, kol jos nepatvirtino kurjeris.
                </p>
              )}
              {request.events.length > 0 ? (
                <ul className="mt-4 space-y-1 text-sm text-muted-foreground">
                  {request.events.map((e) => (
                    <li key={e.at + e.label}>
                      {formatDate(e.at)} – {e.label}
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          ) : null}

          {request.status === "requested" ? (
            <section className="rounded-2xl border bg-card p-5 shadow-soft">
              <h2 className="flex items-center gap-2 text-lg font-semibold">
                <Truck className="size-5 text-found" aria-hidden="true" />
                Kurjeriai, kainos ir terminai
              </h2>
              {connected.length === 0 ? (
                <IntegrationNotice title="Reikia kurjerio integracijos" className="mt-3">
                  <p>
                    Kainos ir pristatymo terminai bus rodomi čia, kai bus prijungtos kurjerių (DHL, DPD, UPS ar kitų) sistemos.
                    Išgalvotų kainų nerodome. Kol kas dėl siuntimo susitarkite su radėju pokalbyje.
                  </p>
                </IntegrationNotice>
              ) : quotes.isPending ? (
                <p className="mt-3 text-sm text-muted-foreground">Gaunami kurjerių pasiūlymai…</p>
              ) : quotes.isError || !quotes.data?.length ? (
                <p className="mt-3 text-sm text-muted-foreground">Šiuo metu kurjerių pasiūlymų gauti nepavyko.</p>
              ) : (
                <ul className="mt-3 space-y-2">
                  {quotes.data.map((q) => (
                    <li key={q.providerId + q.service} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-xl border p-3">
                      <div className="min-w-0">
                        <p className="font-semibold">
                          {courierName(q.providerId)} · {q.service}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatPrice(q.priceCents)} · {q.minDays}–{q.maxDays} d. d.
                        </p>
                      </div>
                      <Button size="sm" onClick={() => void book(q)}>
                        Užsakyti
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}

          {address ? (
            <section className="rounded-2xl bg-secondary p-5 text-sm" data-testid="shipping-address">
              <h2 className="flex items-center gap-2 font-display text-lg font-semibold">
                <Lock className="size-4" aria-hidden="true" />
                Pristatymo adresas (matote tik jūs)
              </h2>
              <address className="mt-2 not-italic text-muted-foreground">
                {address.recipientName}
                <br />
                {address.addressLine}
                <br />
                {address.postalCode} {address.city}, {countryLabel(request.destinationCountry)}
                <br />
                {address.email} · {address.phone}
              </address>
              {request.note ? <p className="mt-3 text-muted-foreground">Pastaba radėjui: {request.note}</p> : null}
            </section>
          ) : null}

          {request.status === "requested" ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline">
                  <XCircle aria-hidden="true" />
                  Atšaukti užklausą
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Atšaukti siuntimo užklausą?</AlertDialogTitle>
                  <AlertDialogDescription>Radėjas matys, kad siuntimo nebereikia. Pokalbis išliks.</AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Palikti</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      cancelShippingRequest(request.id);
                      toast.success("Užklausa atšaukta");
                    }}
                  >
                    Atšaukti užklausą
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
        </div>

        <section>
          <h2 className="text-lg font-semibold">Pokalbis su radėju</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Susitarkite dėl pakavimo ir perdavimo kurjeriui. Nei jūsų, nei radėjo kontaktai čia nerodomi.
          </p>
          {conversation ? <Thread conversationId={conversation.id} className="mt-3" /> : null}
        </section>
      </div>
    </div>
  );
}
