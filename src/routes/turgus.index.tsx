import { createFileRoute } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useMemo } from "react";

import { ProductCard } from "@/components/lf/extras";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PRODUCT_CATEGORIES } from "@/lib/lf/constants";
import { pageMeta } from "@/lib/lf/meta";
import { pickSearch } from "@/lib/lf/search";
import { useMarketProducts } from "@/lib/lf/store";

const KEYS = ["q", "category"] as const;

export const Route = createFileRoute("/turgus/")({
  validateSearch: (search: Record<string, unknown>) => pickSearch(search, KEYS),
  head: () => ({
    meta: pageMeta("Sendaikčių turgus Vilniuje – Lost&Found AI", "Pirkite ir parduokite naudotus daiktus Vilniuje. Turgus atskirtas nuo pamestų ir rastų daiktų skelbimų."),
  }),
  component: MarketPage,
});

function MarketPage() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const products = useMarketProducts();

  function setFilter(key: (typeof KEYS)[number], value: string) {
    const next = { ...search };
    if (value && value !== "all") next[key] = value;
    else delete next[key];
    void navigate({ to: ".", search: next, replace: true });
  }

  const results = useMemo(() => {
    const q = (search.q ?? "").trim().toLowerCase();
    return products.filter(
      (p) => (!search.category || p.category === search.category) && (!q || `${p.title} ${p.description}`.toLowerCase().includes(q)),
    );
  }, [products, search]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Sendaikčių turgus</h1>
      <p className="mt-2 text-muted-foreground">
        Naudoti daiktai Vilniuje. Turgus yra atskiras nuo pamestų ir rastų daiktų skelbimų – rastų daiktų čia parduoti negalima.
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-[minmax(0,1fr)_16rem]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input value={search.q ?? ""} onChange={(e) => setFilter("q", e.target.value)} maxLength={80} placeholder="Ieškoti prekių…" aria-label="Ieškoti prekių" className="h-11 rounded-full bg-card pl-11" />
        </div>
        <Select value={search.category ?? "all"} onValueChange={(v) => setFilter("category", v)}>
          <SelectTrigger className="h-11 w-full bg-card" aria-label="Kategorija">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Visos kategorijos</SelectItem>
            {PRODUCT_CATEGORIES.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      {results.length > 0 ? (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      ) : (
        <p className="mt-6 rounded-2xl border border-dashed p-8 text-center text-muted-foreground">Prekių pagal šią paiešką nerasta.</p>
      )}
    </div>
  );
}
