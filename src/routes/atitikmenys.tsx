import { createFileRoute, Link } from "@tanstack/react-router";
import { Info, Mail, Phone, Plus } from "lucide-react";
import { useMemo, useState } from "react";

import { StatusBadge, TypeBadge } from "@/components/lf/bits";
import { MatchCard } from "@/components/lf/MatchCard";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatDate } from "@/lib/lf/format";
import { findMatches } from "@/lib/lf/matching";
import { isMine, useAppState, usePublicListings } from "@/lib/lf/store";

const TABS = ["mano", "visi", "zinutes"] as const;
type Tab = (typeof TABS)[number];

const TITLE = "Galimi atitikmenys – Lost&Found AI";
const DESCRIPTION = "Pamestų ir rastų daiktų skelbimų galimi atitikmenys pagal kategoriją, spalvą, aprašymą, rajoną ir datą.";

export const Route = createFileRoute("/atitikmenys")({
  validateSearch: (search: Record<string, unknown>): { tab?: Tab } => {
    const tab = TABS.find((t) => t === search["tab"]);
    return tab ? { tab } : {};
  },
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MatchesPage,
});

function MatchesPage() {
  const { tab = "mano" } = Route.useSearch();
  const navigate = Route.useNavigate();
  const listings = usePublicListings();
  const { messages } = useAppState();
  const [minLevel, setMinLevel] = useState("all");

  // Only listings that are live take part, plus the visitor's own that still wait for approval.
  const pool = useMemo(() => listings.filter((l) => l.status === "approved" || l.status === "pending"), [listings]);
  const matches = useMemo(() => findMatches(pool), [pool]);
  const mine = listings.filter(isMine);
  const myIds = new Set(mine.map((l) => l.id));
  const myMessages = messages.filter((m) => myIds.has(m.listingId));

  const shown = matches.filter((m) =>
    minLevel === "high" ? m.level === "high" : minLevel === "medium" ? m.level !== "low" : true,
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Galimi atitikmenys</h1>
      <p className="mt-2 max-w-2xl text-muted-foreground">
        Pamestų ir rastų daiktų skelbimai, kurie gali būti apie tą patį daiktą.
      </p>

      <div className="mt-5 flex gap-3 rounded-2xl bg-warning-soft p-4 text-sm text-warning-ink">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          Tikimybė skaičiuojama pagal kategoriją, spalvą, aprašymą, apytikslę vietą ir datą. <strong>Tai tik pasiūlymas, ne įrodymas</strong> –
          prieš atiduodami daiktą paprašykite jį apibūdinti.
        </p>
      </div>

      <Tabs
        value={tab}
        onValueChange={(v) => {
          const next = TABS.find((t) => t === v);
          void navigate({ to: ".", search: next && next !== "mano" ? { tab: next } : {}, replace: true });
        }}
        className="mt-6"
      >
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-full p-1 sm:w-auto">
          <TabsTrigger value="mano" className="rounded-full px-4 py-2">
            Mano skelbimai ({mine.length})
          </TabsTrigger>
          <TabsTrigger value="visi" className="rounded-full px-4 py-2">
            Visi atitikmenys ({matches.length})
          </TabsTrigger>
          <TabsTrigger value="zinutes" className="rounded-full px-4 py-2">
            Žinutės ({myMessages.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="mano" className="mt-6 space-y-8">
          {mine.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-10 text-center">
              <h2 className="text-xl font-semibold">Dar neturite skelbimų</h2>
              <p className="mt-1 text-muted-foreground">Paskelbkite pamestą ar rastą daiktą ir čia matysite galimus atitikmenis.</p>
              <Button asChild className="mt-5">
                <Link to="/naujas">
                  <Plus aria-hidden="true" />
                  Pridėti skelbimą
                </Link>
              </Button>
            </div>
          ) : (
            mine.map((l) => {
              const own = matches.filter((m) => m.lost.id === l.id || m.found.id === l.id);
              return (
                <section key={l.id}>
                  <div className="flex flex-wrap items-center gap-2">
                    <TypeBadge type={l.type} />
                    <StatusBadge status={l.status} />
                    <Link to="/skelbimai/$id" params={{ id: l.id }} className="min-w-0 font-display text-xl font-semibold hover:underline">
                      {l.title}
                    </Link>
                  </div>
                  {own.length > 0 ? (
                    <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      {own.map((m) => (
                        <MatchCard key={`${m.lost.id}-${m.found.id}`} match={m} />
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 rounded-2xl border border-dashed p-5 text-muted-foreground">
                      {l.status === "resolved" || l.status === "rejected"
                        ? "Šiam skelbimui atitikmenys nebeieškomi."
                        : "Kol kas galimų atitikmenų nerasta."}
                    </p>
                  )}
                </section>
              );
            })
          )}
        </TabsContent>

        <TabsContent value="visi" className="mt-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Rodoma: <span className="font-semibold text-foreground">{shown.length}</span>
            </p>
            <Select value={minLevel} onValueChange={setMinLevel}>
              <SelectTrigger className="w-52" aria-label="Tikimybės filtras">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Visos tikimybės</SelectItem>
                <SelectItem value="medium">Vidutinė ir didelė</SelectItem>
                <SelectItem value="high">Tik didelė</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {shown.length > 0 ? (
            <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {shown.map((m) => (
                <MatchCard key={`${m.lost.id}-${m.found.id}`} match={m} />
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-2xl border border-dashed p-8 text-center text-muted-foreground">Tokių atitikmenų šiuo metu nėra.</p>
          )}
        </TabsContent>

        <TabsContent value="zinutes" className="mt-6">
          <p className="text-sm text-muted-foreground">Žinutės, kurias kiti naudotojai parašė apie jūsų skelbimus. Jas matote tik jūs.</p>
          {myMessages.length > 0 ? (
            <ul className="mt-4 grid gap-4 md:grid-cols-2">
              {myMessages.map((m) => {
                const listing = listings.find((l) => l.id === m.listingId);
                return (
                  <li key={m.id} className="rounded-2xl border bg-card p-5 shadow-soft">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="font-semibold">{m.senderName}</p>
                      <p className="shrink-0 text-xs text-muted-foreground">{formatDate(m.createdAt)}</p>
                    </div>
                    {listing ? (
                      <Link to="/skelbimai/$id" params={{ id: listing.id }} className="text-sm text-muted-foreground hover:underline">
                        Dėl: {listing.title}
                      </Link>
                    ) : null}
                    <p className="mt-3 whitespace-pre-line">{m.body}</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      <Button asChild size="sm">
                        <a href={`mailto:${encodeURIComponent(m.senderEmail)}`}>
                          <Mail aria-hidden="true" />
                          Atsakyti el. paštu
                        </a>
                      </Button>
                      {m.senderPhone ? (
                        <Button asChild size="sm" variant="outline">
                          <a href={`tel:${m.senderPhone.replace(/[^+\d]/g, "")}`}>
                            <Phone aria-hidden="true" />
                            {m.senderPhone}
                          </a>
                        </Button>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 rounded-2xl border border-dashed p-8 text-center text-muted-foreground">Žinučių dar negavote.</p>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
