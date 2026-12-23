import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, MessageCircle, PackageSearch, Search, Truck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { IntegrationNotice } from "@/components/lf/extras";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { countryLabel } from "@/lib/lf/constants";
import { COURIERS, isCourierConnected } from "@/lib/lf/couriers";
import { formatDate } from "@/lib/lf/format";
import { pageMeta } from "@/lib/lf/meta";
import { SHIPMENT_STATUS_LABEL } from "@/lib/lf/shipping";
import { isMe, useAppState } from "@/lib/lf/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/siuntimas/")({
  head: () => ({
    meta: pageMeta(
      "Rasto daikto siuntimas į užsienį – Lost&Found AI",
      "Jei jūsų pamestas daiktas rastas Lietuvoje, o jūs jau kitoje šalyje – pateikite siuntimo užklausą ir susitarkite su radėju saugiai.",
    ),
  }),
  component: ShippingHome,
});

const STEPS = [
  { title: "Raskite savo daiktą", text: "Tarp rastų daiktų skelbimų suraskite savąjį ir atidarykite skelbimą.", needs: false },
  { title: "Pateikite siuntimo užklausą", text: "Nurodykite šalį, pristatymo adresą ir kontaktus. Jie lieka privatūs.", needs: false },
  { title: "Pasirinkite kurjerį", text: "Matysite tikras kurjerių kainas ir pristatymo terminus.", needs: true },
  { title: "Sekite siuntą", text: "Kai kurjeris patvirtins siuntą, gausite sekimo numerį.", needs: true },
];

function ShippingHome() {
  const { shippingRequests, listings } = useAppState();
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const mine = shippingRequests.filter((r) => isMe(r.requesterId));

  function onTrack(e: FormEvent) {
    e.preventDefault();
    const value = code.trim().toLowerCase();
    const request = shippingRequests.find((r) => r.id.toLowerCase() === value || r.courier?.trackingNumber.toLowerCase() === value);
    if (!request || !isMe(request.requesterId)) {
      toast.error("Tokios siuntimo užklausos neradome", { description: "Patikrinkite užklausos kodą arba sekimo numerį." });
      return;
    }
    void navigate({ to: "/siuntimas/$id", params: { id: request.id } });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="grid gap-6 rounded-3xl border bg-hero p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:p-10">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full border bg-card/70 px-3 py-1 text-sm font-medium">
            <Truck className="size-3.5 text-found" aria-hidden="true" />
            Tarptautinis daikto grąžinimas
          </p>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight sm:text-5xl">Daiktas rastas Vilniuje, o jūs jau kitoje šalyje?</h1>
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground">
            Pateikite siuntimo užklausą ir saugiai susitarkite su radėju dėl daikto grąžinimo. Jūsų adresas ir kontaktai viešai nerodomi.
          </p>
        </div>
        <Button asChild size="lg" variant="found">
          <Link to="/skelbimai" search={{ type: "found" }}>
            <Search aria-hidden="true" />
            Ieškoti rasto daikto
          </Link>
        </Button>
      </div>

      <IntegrationNotice title="Kurjerių sistemos dar neprijungtos" className="mt-6">
        <p>
          Jau dabar galite pateikti užklausą ir susirašyti su radėju. Kurjerių kainos, pristatymo terminai, siuntos užsakymas ir
          sekimas pradės veikti tik prijungus kurjerių (DHL, DPD, UPS ar kitų) sistemas. Iki tol jokia siunta nelaikoma užsakyta.
        </p>
      </IntegrationNotice>

      <section className="mt-10">
        <h2 className="text-2xl font-bold">Kaip tai veikia</h2>
        <ol className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="rounded-2xl border bg-card p-5 shadow-soft">
              <span className="font-display text-sm font-semibold text-muted-foreground">{i + 1} žingsnis</span>
              <h3 className="mt-2 text-lg font-semibold">{s.title}</h3>
              <p className="mt-1.5 text-sm text-muted-foreground">{s.text}</p>
              {s.needs ? (
                <p className="mt-3 inline-flex rounded-full bg-warning-soft px-2.5 py-1 text-xs font-semibold text-warning-ink">
                  Reikia kurjerio integracijos
                </p>
              ) : (
                <p className="mt-3 inline-flex rounded-full bg-found-soft px-2.5 py-1 text-xs font-semibold text-found-ink">Veikia jau dabar</p>
              )}
            </li>
          ))}
        </ol>
      </section>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        <section>
          <h2 className="text-2xl font-bold">Mano siuntimo užklausos</h2>
          {mine.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {mine.map((r) => {
                const listing = listings.find((l) => l.id === r.listingId);
                return (
                  <li key={r.id}>
                    <Link
                      to="/siuntimas/$id"
                      params={{ id: r.id }}
                      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft transition hover:border-primary"
                      data-testid="shipping-request"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{listing?.title ?? "Pašalintas skelbimas"}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          Į: {countryLabel(r.destinationCountry)} · {formatDate(r.createdAt)} · kodas {r.id.toUpperCase()}
                        </p>
                        <p
                          className={cn(
                            "mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold",
                            r.status === "requested" ? "bg-warning-soft text-warning-ink" : "bg-secondary text-secondary-foreground",
                          )}
                        >
                          {SHIPMENT_STATUS_LABEL[r.status]}
                        </p>
                      </div>
                      <ArrowRight className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 rounded-2xl border border-dashed p-6 text-center text-muted-foreground">
              Siuntimo užklausų dar neturite. Atidarykite rasto daikto skelbimą ir pasirinkite „Siųsti į užsienį“.
            </p>
          )}

          <form onSubmit={onTrack} className="mt-6 rounded-2xl border bg-card p-5 shadow-soft">
            <h3 className="flex items-center gap-2 text-lg font-semibold">
              <PackageSearch className="size-5 text-found" aria-hidden="true" />
              Sekti siuntą
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">Įveskite užklausos kodą arba kurjerio sekimo numerį.</p>
            <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <Input value={code} onChange={(e) => setCode(e.target.value)} maxLength={40} placeholder="Pvz., S-KUPRINE" aria-label="Užklausos kodas arba sekimo numeris" />
              <Button type="submit">Sekti</Button>
            </div>
          </form>
        </section>

        <section>
          <h2 className="text-2xl font-bold">Kurjerių integracijos</h2>
          <ul className="mt-4 space-y-3">
            {COURIERS.map((c) => {
              const on = isCourierConnected(c.id);
              return (
                <li key={c.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border bg-card p-4 shadow-soft" data-testid="courier">
                  <p className="min-w-0 font-semibold">{c.name}</p>
                  <span
                    className={cn(
                      "shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold",
                      on ? "bg-found-soft text-found-ink" : "bg-warning-soft text-warning-ink",
                    )}
                  >
                    {on ? "Prijungta" : "Neprijungta"}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            Kiekvienam kurjeriui reikia atskiros verslo sutarties ir prieigos prie jo sistemos. Prijungus kurjerį, čia ir užklausos
            puslapyje atsiras jo kainos, terminai ir siuntos sekimas.
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/zinutes">
              <MessageCircle aria-hidden="true" />
              Pokalbiai su radėjais
            </Link>
          </Button>
        </section>
      </div>
    </div>
  );
}
