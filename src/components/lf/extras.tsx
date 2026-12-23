import { Link } from "@tanstack/react-router";
import { ImagePlus, MapPin, Plug, Send, ShoppingBag, X } from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { conditionLabel, districtLabel } from "@/lib/lf/constants";
import { describeConversation } from "@/lib/lf/conversations";
import { formatDate } from "@/lib/lf/format";
import { shrinkImage } from "@/lib/lf/image";
import { formatPrice } from "@/lib/lf/market";
import { isMe, isMyProduct, sendChatMessage, useAppState } from "@/lib/lf/store";
import type { Product, ProductStatus } from "@/lib/lf/types";
import { chatSchema } from "@/lib/lf/validation";
import { cn } from "@/lib/utils";
import { FieldError } from "./bits";

/** Marks a part of the app that cannot work until an outside service is connected. */
export function IntegrationNotice({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("flex gap-3 rounded-2xl bg-warning-soft p-4 text-sm text-warning-ink", className)} data-testid="integration-notice">
      <Plug className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0">
        <p className="font-semibold">{title}</p>
        <div className="mt-1">{children}</div>
      </div>
    </div>
  );
}

const PRODUCT_STATUS: Record<ProductStatus, { label: string; className: string }> = {
  pending: { label: "Laukia patvirtinimo", className: "bg-warning-soft text-warning-ink" },
  approved: { label: "Parduodama", className: "bg-found-soft text-found-ink" },
  rejected: { label: "Atmesta", className: "bg-lost-soft text-lost-ink" },
  sold: { label: "Parduota", className: "bg-secondary text-secondary-foreground" },
};

export function ProductStatusBadge({ status, className }: { status: ProductStatus; className?: string }) {
  const s = PRODUCT_STATUS[status];
  return <span className={cn("inline-flex rounded-full px-2.5 py-1 text-xs font-semibold", s.className, className)}>{s.label}</span>;
}

export function ProductImage({
  product,
  index = 0,
  className,
  priority = false,
}: {
  product: Pick<Product, "photos" | "title">;
  index?: number;
  className?: string;
  priority?: boolean;
}) {
  const photo = product.photos[index];
  if (photo) {
    return (
      <img
        src={photo}
        alt={product.title}
        loading={priority ? "eager" : "lazy"}
        {...(priority ? { fetchPriority: "high" as const } : {})}
        className={cn("size-full object-cover", className)}
      />
    );
  }
  return (
    <div className={cn("flex size-full items-center justify-center bg-secondary text-muted-foreground", className)}>
      <ShoppingBag className="size-1/3 opacity-60" aria-hidden="true" />
    </div>
  );
}

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link
      to="/turgus/$id"
      params={{ id: product.id }}
      className="group flex flex-col overflow-hidden rounded-2xl border bg-card shadow-soft transition hover:-translate-y-0.5 hover:shadow-lift focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      data-testid="product-card"
    >
      <div className="relative aspect-4/3 overflow-hidden">
        <ProductImage product={product} className="transition duration-300 group-hover:scale-[1.03]" />
        {product.status !== "approved" ? (
          <ProductStatusBadge status={product.status} className="absolute left-3 top-3 shadow-sm" />
        ) : null}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-4">
        <p className="font-display text-xl font-bold">{formatPrice(product.priceCents)}</p>
        <h3 className="line-clamp-2 text-base font-semibold leading-snug">{product.title}</h3>
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-sm text-muted-foreground">
          <span>{conditionLabel(product.condition)}</span>
          <span className="inline-flex items-center gap-1">
            <MapPin className="size-3.5" aria-hidden="true" />
            {districtLabel(product.district)}
          </span>
          {isMyProduct(product) ? <span className="font-medium text-found-ink">Jūsų prekė</span> : null}
        </div>
      </div>
    </Link>
  );
}

/** Up to `max` photos, shrunk in the browser before they are stored. */
export function PhotoPicker({ photos, onChange, max = 4 }: { photos: string[]; onChange: (photos: string[]) => void; max?: number }) {
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFiles(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    const next = [...photos];
    for (const file of files) {
      if (next.length >= max) {
        toast.error(`Daugiausia ${max} nuotraukos`);
        break;
      }
      if (!file.type.startsWith("image/") || file.size > 15 * 1024 * 1024) {
        toast.error("Pasirinkite nuotraukos failą iki 15 MB");
        continue;
      }
      try {
        next.push(await shrinkImage(file));
      } catch {
        toast.error("Nepavyko nuskaityti nuotraukos");
      }
    }
    onChange(next);
  }

  return (
    <div>
      <input ref={fileRef} id="p-photos" type="file" accept="image/*" multiple onChange={onFiles} className="sr-only" />
      <div className="mt-1.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {photos.map((photo, i) => (
          <div key={photo.slice(-32) + i} className="relative aspect-square overflow-hidden rounded-xl border">
            <img src={photo} alt={`Nuotrauka ${i + 1}`} className="size-full object-cover" />
            <Button
              type="button"
              size="icon-sm"
              variant="secondary"
              className="absolute right-1.5 top-1.5"
              onClick={() => onChange(photos.filter((_, j) => j !== i))}
              aria-label={`Pašalinti nuotrauką ${i + 1}`}
            >
              <X />
            </Button>
          </div>
        ))}
        {photos.length < max ? (
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex aspect-square flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-3 text-center text-sm text-muted-foreground transition hover:border-primary hover:text-foreground"
          >
            <ImagePlus className="size-6" aria-hidden="true" />
            Pridėti nuotrauką
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** A private conversation: only its two participants (and moderators) can read it. */
export function Thread({ conversationId, className }: { conversationId: string; className?: string }) {
  const state = useAppState();
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | undefined>();
  const conversation = state.conversations.find((c) => c.id === conversationId);
  if (!conversation) return null;
  const info = describeConversation(state, conversation);
  const messages = state.chatMessages
    .filter((m) => m.conversationId === conversationId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = chatSchema.safeParse({ body });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }
    sendChatMessage(conversationId, parsed.data.body);
    setBody("");
    setError(undefined);
  }

  return (
    <div className={cn("rounded-2xl border bg-card shadow-soft", className)} data-testid="thread">
      <ul className="max-h-[26rem] space-y-3 overflow-y-auto p-4" aria-label="Žinutės">
        {messages.length === 0 ? (
          <li className="py-6 text-center text-sm text-muted-foreground">Žinučių dar nėra. Parašykite pirmi.</li>
        ) : null}
        {messages.map((m) => {
          const mine = isMe(m.senderId);
          return (
            <li key={m.id} className={cn("flex flex-col", mine ? "items-end" : "items-start")}>
              <p className="mb-1 text-xs text-muted-foreground">
                {mine ? "Jūs" : info.other} · {formatDate(m.createdAt)}
              </p>
              <p
                className={cn(
                  "max-w-[85%] whitespace-pre-line break-words rounded-2xl px-3.5 py-2.5 text-sm",
                  mine ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-secondary text-secondary-foreground",
                )}
              >
                {m.body}
              </p>
            </li>
          );
        })}
      </ul>
      <form onSubmit={onSubmit} className="border-t p-3" noValidate>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-end gap-2">
          <Textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={1000}
            rows={2}
            placeholder="Rašykite žinutę…"
            aria-label="Žinutė"
            className="min-h-0 resize-none"
          />
          <Button type="submit" size="icon-lg" aria-label="Siųsti žinutę">
            <Send />
          </Button>
        </div>
        <FieldError message={error} />
        <p className="mt-2 text-xs text-muted-foreground">
          Pokalbį mato tik jo dalyviai. Demonstracinėje versijoje kita pusė atsakyti dar negali – tam reikia naudotojų paskyrų.
        </p>
      </form>
    </div>
  );
}
