import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, SearchX, X } from "lucide-react";
import { useMemo } from "react";

import { ListingCard } from "@/components/lf/ListingCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CATEGORIES, COLORS, DISTRICTS } from "@/lib/lf/constants";
import { pickSearch } from "@/lib/lf/search";
import { usePublicListings } from "@/lib/lf/store";
import { cn } from "@/lib/utils";

const KEYS = ["q", "type", "category", "color", "district", "from", "to"] as const;
type FilterKey = (typeof KEYS)[number];

const TITLE = "Pamestų ir rastų daiktų skelbimai Vilniuje – Lost&Found AI";
const DESCRIPTION = "Ieškokite pamestų ir rastų daiktų Vilniuje pagal kategoriją, spalvą, rajoną ir datą.";

export const Route = createFileRoute("/skelbimai/")({
  validateSearch: (search: Record<string, unknown>) => pickSearch(search, KEYS),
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
  component: ListingsPage,
});

const TYPES = [
  { value: "", label: "Visi" },
  { value: "lost", label: "Pamesta" },
  { value: "found", label: "Rasta" },
];

function norm(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function ListingsPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const listings = usePublicListings();

  function setFilter(key: FilterKey, value: string) {
    const next = { ...search };
    if (value && value !== "all") next[key] = value;
    else delete next[key];
    void navigate({ to: ".", search: next, replace: true });
  }

  const results = useMemo(() => {
    const words = norm(search.q ?? "")
      .split(/\s+/)
      .filter(Boolean);
    return listings.filter((l) => {
      if (search.type && l.type !== search.type) return false;
      if (search.category && l.category !== search.category) return false;
      if (search.color && l.color !== search.color) return false;
      if (search.district && l.district !== search.district) return false;
      if (search.from && l.date < search.from) return false;
      if (search.to && l.date > search.to) return false;
      if (words.length) {
        const hay = norm(`${l.title} ${l.description}`);
        if (!words.every((w) => hay.includes(w.slice(0, Math.max(4, w.length - 2))))) return false;
      }
      return true;
    });
  }, [listings, search]);

  const activeCount = KEYS.filter((k) => search[k]).length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Skelbimai</h1>
      <p className="mt-2 text-muted-foreground">Pamesti ir rasti daiktai Vilniuje. Rodomas tik apytikslis rajonas.</p>

      <div className="mt-6 rounded-2xl border bg-card p-4 shadow-soft">
        <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={search.q ?? ""}
              onChange={(e) => setFilter("q", e.target.value)}
              placeholder="Ieškoti pagal pavadinimą ar aprašymą"
              aria-label="Ieškoti skelbimų"
              maxLength={80}
              className="h-11 rounded-full pl-11 text-base"
            />
          </div>
          <div className="flex rounded-full bg-muted p-1" role="group" aria-label="Skelbimo tipas">
            {TYPES.map((t) => {
              const on = (search.type ?? "") === t.value;
              return (
                <button
                  key={t.label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter("type", t.value)}
                  className={cn(
                    "flex-1 rounded-full px-4 py-2 text-sm font-semibold transition",
                    on ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div>
            <Label htmlFor="f-category">Kategorija</Label>
            <Select value={search.category ?? "all"} onValueChange={(v) => setFilter("category", v)}>
              <SelectTrigger id="f-category" className="mt-1.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Visos</SelectItem>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="f-color">Spalva</Label>
            <Select value={search.color ?? "all"} onValueChange={(v) => setFilter("color", v)}>
              <SelectTrigger id="f-color" className="mt-1.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Visos</SelectItem>
                {COLORS.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 lg:col-span-1">
            <Label htmlFor="f-district">Rajonas</Label>
            <Select value={search.district ?? "all"} onValueChange={(v) => setFilter("district", v)}>
              <SelectTrigger id="f-district" className="mt-1.5 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Visas Vilnius</SelectItem>
                {DISTRICTS.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="f-from">Data nuo</Label>
            <Input id="f-from" type="date" value={search.from ?? ""} onChange={(e) => setFilter("from", e.target.value)} className="mt-1.5" />
          </div>
          <div>
            <Label htmlFor="f-to">Data iki</Label>
            <Input id="f-to" type="date" value={search.to ?? ""} onChange={(e) => setFilter("to", e.target.value)} className="mt-1.5" />
          </div>
        </div>
      </div>

      <div className="mt-6 flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          Rasta skelbimų: <span className="font-semibold text-foreground">{results.length}</span>
        </p>
        {activeCount > 0 ? (
          <Button asChild variant="ghost" size="sm">
            <Link to="/skelbimai">
              <X aria-hidden="true" />
              Išvalyti filtrus
            </Link>
          </Button>
        ) : null}
      </div>

      {results.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((l, i) => (
            <ListingCard key={l.id} listing={l} priority={i < 3} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed p-10 text-center">
          <SearchX className="mx-auto size-10 text-muted-foreground" aria-hidden="true" />
          <h2 className="mt-3 text-xl font-semibold">Pagal šiuos filtrus nieko nerasta</h2>
          <p className="mt-1 text-muted-foreground">Pabandykite pakeisti paiešką arba paskelbkite savo skelbimą.</p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <Button asChild variant="outline">
              <Link to="/skelbimai">Išvalyti filtrus</Link>
            </Button>
            <Button asChild>
              <Link to="/naujas">Pridėti skelbimą</Link>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
