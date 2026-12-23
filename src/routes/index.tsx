import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowRight, Lock, MapPin, MessageCircle, PackageSearch, Search, Sparkles } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import { CategoryIcon } from "@/components/lf/CategoryIcon";
import { ListingCard } from "@/components/lf/ListingCard";
import { MatchCard } from "@/components/lf/MatchCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CATEGORIES } from "@/lib/lf/constants";
import { findMatches } from "@/lib/lf/matching";
import { usePublicListings } from "@/lib/lf/store";

const TITLE = "Lost&Found AI – pamesti ir rasti daiktai Vilniuje";
const DESCRIPTION =
  "Paskelbkite pamestą ar rastą daiktą Vilniuje, ieškokite pagal kategoriją, spalvą ir rajoną ir gaukite galimų atitikmenų pasiūlymus.";

export const Route = createFileRoute("/")({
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
  component: Index,
});

const STEPS = [
  {
    Icon: PackageSearch,
    title: "Paskelbkite",
    text: "Aprašykite pamestą ar rastą daiktą: kategoriją, spalvą, rajoną ir datą. Nuotrauka – jei turite.",
  },
  {
    Icon: Sparkles,
    title: "Gaukite pasiūlymus",
    text: "Sistema palygina skelbimus ir parodo galimus atitikmenis. Tai užuomina, kurią verta patikrinti, – ne įrodymas.",
  },
  {
    Icon: MessageCircle,
    title: "Susisiekite saugiai",
    text: "Rašykite per formą. Jūsų kontaktai ir tiksli vieta viešai nerodomi.",
  },
];

function Index() {
  const listings = usePublicListings();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const matches = useMemo(() => findMatches(listings), [listings]);
  const topMatch = matches[0];
  const active = listings.filter((l) => l.status === "approved");

  function onSearch(e: FormEvent) {
    e.preventDefault();
    const term = q.trim();
    void navigate({ to: "/skelbimai", search: term ? { q: term } : {} });
  }

  return (
    <>
      <section className="bg-hero border-b">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:items-center md:py-16">
          <div>
            <p className="inline-flex items-center gap-1.5 rounded-full border bg-card/70 px-3 py-1 text-sm font-medium">
              <MapPin className="size-3.5 text-found" aria-hidden="true" />
              Vilnius · demonstracinė versija
            </p>
            <h1 className="mt-5 text-[2.6rem] font-extrabold leading-[1.02] sm:text-6xl">
              Pametei? Radai?
              <br />
              <span className="text-found">Padėsime susitikti.</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-muted-foreground">
              Pamestų ir rastų daiktų skelbimai Vilniuje. Lost&amp;Found AI palygina skelbimus ir pasiūlo, kurie iš jų
              gali būti apie tą patį daiktą.
            </p>
            <div className="mt-6 grid gap-3 sm:flex">
              <Button asChild size="lg" variant="lost">
                <Link to="/naujas" search={{ type: "lost" }}>
                  Pamečiau daiktą
                </Link>
              </Button>
              <Button asChild size="lg" variant="found">
                <Link to="/naujas" search={{ type: "found" }}>
                  Radau daiktą
                </Link>
              </Button>
            </div>
            <form onSubmit={onSearch} className="mt-6 flex max-w-xl gap-2" role="search">
              <div className="relative min-w-0 flex-1">
                <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Pvz., juoda piniginė, raktai…"
                  aria-label="Ieškoti skelbimų"
                  maxLength={80}
                  className="h-12 rounded-full bg-card pl-11 text-base"
                />
              </div>
              <Button type="submit" size="lg">
                Ieškoti
              </Button>
            </form>
            <dl className="mt-8 flex gap-8 text-sm text-muted-foreground">
              <div>
                <dt>Aktyvių skelbimų</dt>
                <dd className="font-display text-3xl font-bold text-foreground">{active.length}</dd>
              </div>
              <div>
                <dt>Galimų atitikmenų</dt>
                <dd className="font-display text-3xl font-bold text-foreground">{matches.length}</dd>
              </div>
            </dl>
          </div>

          {topMatch ? (
            <div className="md:pl-6">
              <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-found-ink">
                <Sparkles className="size-4" aria-hidden="true" />
                Galimo atitikmens pavyzdys
              </p>
              <div className="md:rotate-1">
                <MatchCard match={topMatch} />
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-2xl font-bold">Ieškokite pagal kategoriją</h2>
        <div className="-mx-4 mt-4 flex gap-2 overflow-x-auto px-4 pb-2 md:mx-0 md:flex-wrap md:px-0">
          {CATEGORIES.map((c) => (
            <Link
              key={c.id}
              to="/skelbimai"
              search={{ category: c.id }}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border bg-card px-4 py-2.5 text-sm font-medium transition hover:border-primary hover:bg-accent"
            >
              <CategoryIcon category={c.id} className="size-4 text-found" />
              {c.label}
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-10">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-bold">Naujausi skelbimai</h2>
          <Link to="/skelbimai" className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-primary hover:underline">
            Visi skelbimai
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {listings.slice(0, 6).map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      </section>

      <section className="border-y bg-secondary/60">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-2xl font-bold">Kaip tai veikia</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {STEPS.map((s, i) => (
              <li key={s.title} className="rounded-2xl border bg-card p-5 shadow-soft">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-full bg-lime text-lime-foreground">
                    <s.Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-display text-sm font-semibold text-muted-foreground">{i + 1} žingsnis</span>
                </div>
                <h3 className="mt-4 text-lg font-semibold">{s.title}</h3>
                <p className="mt-1.5 text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-6 rounded-3xl bg-primary p-6 text-primary-foreground md:grid-cols-[auto_minmax(0,1fr)_auto] md:items-center md:p-10">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-lime text-lime-foreground">
            <Lock className="size-7" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-2xl font-bold">Jūsų duomenys lieka privatūs</h2>
            <p className="mt-2 max-w-2xl text-primary-foreground/80">
              Viešai rodomas tik rajonas – ne tikslus adresas. Telefono numeriai ir el. pašto adresai skelbimuose
              nerodomi: susisiekiama tik per žinučių formą.
            </p>
          </div>
          <Button asChild size="lg" variant="lime">
            <Link to="/naujas">Pridėti skelbimą</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
