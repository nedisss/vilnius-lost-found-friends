import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, MessageCircle } from "lucide-react";

import { IntegrationNotice, ProductImage, ProductStatusBadge } from "@/components/lf/extras";
import { Button } from "@/components/ui/button";
import { conditionLabel, districtLabel, productCategoryLabel } from "@/lib/lf/constants";
import { formatPrice } from "@/lib/lf/market";
import { pageMeta } from "@/lib/lf/meta";
import { isMyProduct, openConversation, useAppState, useMarketProducts } from "@/lib/lf/store";

export const Route = createFileRoute("/turgus/$id")({
  head: () => ({ meta: pageMeta("Prekė – Lost&Found AI turgus", "Naudoto daikto skelbimas Vilniaus sendaikčių turguje.") }),
  component: ProductPage,
});

function ProductPage() {
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { sellers } = useAppState();
  const product = useMarketProducts().find((p) => p.id === id);

  if (!product) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-bold">Prekė nerasta</h1>
        <Button asChild className="mt-6">
          <Link to="/turgus">Į turgų</Link>
        </Button>
      </div>
    );
  }
  const seller = sellers.find((s) => s.id === product.sellerId);

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <Link to="/turgus" className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Visos prekės
      </Link>
      <div className="mt-4 grid gap-6 md:grid-cols-2 md:gap-10">
        <div className="aspect-4/3 overflow-hidden rounded-3xl border shadow-soft">
          <ProductImage product={product} priority />
        </div>
        <div className="min-w-0">
          {product.status !== "approved" ? <ProductStatusBadge status={product.status} /> : null}
          <h1 className="mt-2 text-3xl font-extrabold leading-tight sm:text-4xl">{product.title}</h1>
          <p className="mt-2 font-display text-3xl font-bold text-found-ink">{formatPrice(product.priceCents)}</p>
          <p className="mt-3 text-sm text-muted-foreground">
            {productCategoryLabel(product.category)} · {conditionLabel(product.condition)} · Vilnius, {districtLabel(product.district)}
          </p>
          <p className="mt-4 whitespace-pre-line text-muted-foreground">{product.description}</p>
          {seller ? (
            <div className="mt-5 rounded-2xl border bg-card p-4">
              <p className="text-sm text-muted-foreground">Pardavėjas</p>
              <p className="font-semibold">{seller.displayName}</p>
              <p className="mt-1 text-sm text-muted-foreground">{seller.about}</p>
            </div>
          ) : null}
          {!isMyProduct(product) && product.status === "approved" ? (
            <Button
              size="lg"
              className="mt-5 w-full"
              onClick={() => void navigate({ to: "/zinutes/$id", params: { id: openConversation("market", product.id, product.sellerId) } })}
            >
              <MessageCircle aria-hidden="true" />
              Rašyti pardavėjui
            </Button>
          ) : null}
          <IntegrationNotice title="Mokėjimai internetu dar neprijungti" className="mt-4">
            <p>Pirkti ir apmokėti per platformą dar negalima. Dėl pirkimo susitarkite su pardavėju žinutėmis.</p>
          </IntegrationNotice>
        </div>
      </div>
    </div>
  );
}
