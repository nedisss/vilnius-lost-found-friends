import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ImagePlus, Lock, X } from "lucide-react";
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";

import { FieldError } from "@/components/lf/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES, COLORS, DISTRICTS, type CategoryId, type ColorId, type DistrictId } from "@/lib/lf/constants";
import { todayIso } from "@/lib/lf/format";
import { createListing } from "@/lib/lf/store";
import type { ListingType } from "@/lib/lf/types";
import { fieldErrors, listingSchema } from "@/lib/lf/validation";
import { cn } from "@/lib/utils";

const TITLE = "Pridėti skelbimą – Lost&Found AI";
const DESCRIPTION = "Paskelbkite pamestą ar rastą daiktą Vilniuje. Kontaktai ir tiksli vieta viešai nerodomi.";

export const Route = createFileRoute("/naujas")({
  validateSearch: (search: Record<string, unknown>): { type?: ListingType } => {
    const type = search["type"];
    return type === "lost" || type === "found" ? { type } : {};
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
  component: NewListingPage,
});

const EMPTY = {
  title: "",
  category: "",
  color: "",
  description: "",
  district: "",
  exactLocation: "",
  date: "",
  contactName: "",
  contactEmail: "",
  contactPhone: "",
};

/** Shrinks a photo in the browser so it stays small enough to store. */
function shrinkImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 800 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext("2d");
      URL.revokeObjectURL(url);
      if (!ctx) return reject(new Error("canvas"));
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL("image/jpeg", 0.75));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    img.src = url;
  });
}

function NewListingPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [type, setType] = useState<ListingType>(search.type ?? "lost");
  const [values, setValues] = useState(EMPTY);
  const [photo, setPhoto] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [today, setToday] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const t = todayIso();
    setToday(t);
    setValues((v) => (v.date ? v : { ...v, date: t }));
  }, []);

  const set = (key: keyof typeof EMPTY) => (value: string) => setValues((v) => ({ ...v, [key]: value }));
  const onInput = (key: keyof typeof EMPTY) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    set(key)(e.target.value);

  async function onPhoto(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Pasirinkite nuotraukos failą");
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      toast.error("Nuotrauka per didelė (daugiausia 15 MB)");
      return;
    }
    try {
      setPhoto(await shrinkImage(file));
    } catch {
      toast.error("Nepavyko nuskaityti nuotraukos");
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = listingSchema.safeParse({ type, ...values });
    const found = parsed.success ? {} : fieldErrors(parsed.error);
    if (parsed.success && parsed.data.date > todayIso()) found["date"] = "Data negali būti ateityje";
    if (!parsed.success || Object.keys(found).length > 0) {
      setErrors(found);
      toast.error("Patikrinkite pažymėtus laukus");
      const first = Object.keys(found)[0];
      if (first) document.getElementById(`n-${first}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    const d = parsed.data;
    const id = createListing({
      type: d.type,
      title: d.title,
      category: d.category as CategoryId,
      color: d.color as ColorId,
      description: d.description,
      district: d.district as DistrictId,
      date: d.date,
      contactName: d.contactName,
      contactEmail: d.contactEmail,
      ...(photo ? { photo } : {}),
      ...(d.contactPhone ? { contactPhone: d.contactPhone } : {}),
      ...(d.exactLocation ? { exactLocation: d.exactLocation } : {}),
    });
    toast.success("Skelbimas pateiktas", {
      description: "Kiti jį matys, kai patvirtins moderatorius. Galimus atitikmenis matote jau dabar.",
    });
    void navigate({ to: "/skelbimai/$id", params: { id } });
  }

  const lost = type === "lost";

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-3xl font-extrabold sm:text-4xl">Naujas skelbimas</h1>
      <p className="mt-2 text-muted-foreground">Kuo tiksliau aprašysite daiktą, tuo geresni bus atitikmenų pasiūlymai.</p>

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-6">
        <div className="grid grid-cols-2 gap-2 rounded-full bg-muted p-1.5" role="group" aria-label="Skelbimo tipas">
          {(
            [
              { value: "lost", label: "Pamečiau" },
              { value: "found", label: "Radau" },
            ] as const
          ).map((t) => (
            <button
              key={t.value}
              type="button"
              aria-pressed={type === t.value}
              onClick={() => setType(t.value)}
              className={cn(
                "rounded-full py-3 text-base font-semibold transition",
                type === t.value
                  ? t.value === "lost"
                    ? "bg-lost text-primary-foreground shadow-sm"
                    : "bg-found text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>

        <fieldset className="space-y-5 rounded-2xl border bg-card p-5 shadow-soft">
          <legend className="px-1 font-display text-lg font-semibold">Viešai rodoma informacija</legend>

          <div>
            <Label htmlFor="n-title">Pavadinimas</Label>
            <Input id="n-title" value={values.title} onChange={onInput("title")} maxLength={80} placeholder={lost ? "Pvz., Pamesta juoda piniginė" : "Pvz., Rasti raktai su pakabuku"} className="mt-1.5" />
            <FieldError message={errors["title"]} />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="n-category">Kategorija</Label>
              <Select value={values.category} onValueChange={set("category")}>
                <SelectTrigger id="n-category" className="mt-1.5 w-full">
                  <SelectValue placeholder="Pasirinkite" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={errors["category"]} />
            </div>
            <div>
              <Label htmlFor="n-date">{lost ? "Kada pamesta" : "Kada rasta"}</Label>
              <Input id="n-date" type="date" value={values.date} onChange={onInput("date")} {...(today ? { max: today } : {})} className="mt-1.5" />
              <FieldError message={errors["date"]} />
            </div>
          </div>

          <div id="n-color">
            <Label id="n-color-label">Spalva</Label>
            <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-labelledby="n-color-label">
              {COLORS.map((c) => {
                const on = values.color === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => set("color")(c.id)}
                    className={cn(
                      "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium transition",
                      on ? "border-primary bg-accent text-accent-foreground" : "bg-card hover:border-primary/50",
                    )}
                  >
                    <span className="size-4 rounded-full border border-foreground/20" style={{ background: c.swatch }} aria-hidden="true" />
                    {c.label}
                  </button>
                );
              })}
            </div>
            <FieldError message={errors["color"]} />
          </div>

          <div>
            <Label htmlFor="n-description">Aprašymas</Label>
            <Textarea
              id="n-description"
              value={values.description}
              onChange={onInput("description")}
              maxLength={800}
              rows={4}
              placeholder="Medžiaga, dydis, išskirtinės žymės. Nerašykite telefono, el. pašto ar adreso."
              className="mt-1.5"
            />
            <FieldError message={errors["description"]} />
          </div>

          <div>
            <Label htmlFor="n-district">Rajonas (apytikslė vieta)</Label>
            <Select value={values.district} onValueChange={set("district")}>
              <SelectTrigger id="n-district" className="mt-1.5 w-full">
                <SelectValue placeholder="Pasirinkite Vilniaus rajoną" />
              </SelectTrigger>
              <SelectContent>
                {DISTRICTS.map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={errors["district"]} />
          </div>

          <div>
            <Label htmlFor="n-photo">Nuotrauka (neprivaloma)</Label>
            <input ref={fileRef} id="n-photo" type="file" accept="image/*" onChange={onPhoto} className="sr-only" />
            {photo ? (
              <div className="relative mt-1.5 w-fit">
                <img src={photo} alt="Pasirinkta nuotrauka" className="h-40 rounded-xl border object-cover" />
                <Button type="button" size="icon-sm" variant="secondary" className="absolute right-2 top-2" onClick={() => setPhoto(null)} aria-label="Pašalinti nuotrauką">
                  <X />
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="mt-1.5 flex w-full flex-col items-center gap-2 rounded-xl border border-dashed p-6 text-sm text-muted-foreground transition hover:border-primary hover:text-foreground"
              >
                <ImagePlus className="size-6" aria-hidden="true" />
                Pridėti nuotrauką
              </button>
            )}
          </div>
        </fieldset>

        <fieldset className="space-y-5 rounded-2xl border bg-secondary/60 p-5">
          <legend className="flex items-center gap-2 px-1 font-display text-lg font-semibold">
            <Lock className="size-4" aria-hidden="true" />
            Privati informacija
          </legend>
          <p className="text-sm text-muted-foreground">
            Šių duomenų viešai nerodome. Juos mato tik moderatoriai; kiti naudotojai jums rašo per žinučių formą.
          </p>

          <div>
            <Label htmlFor="n-exactLocation">Tikslesnė vieta (neprivaloma)</Label>
            <Input id="n-exactLocation" value={values.exactLocation} onChange={onInput("exactLocation")} maxLength={200} placeholder="Pvz., stotelė, parkas, gatvė" className="mt-1.5 bg-card" />
            <FieldError message={errors["exactLocation"]} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="n-contactName">Jūsų vardas</Label>
              <Input id="n-contactName" value={values.contactName} onChange={onInput("contactName")} maxLength={80} autoComplete="given-name" className="mt-1.5 bg-card" />
              <FieldError message={errors["contactName"]} />
            </div>
            <div>
              <Label htmlFor="n-contactEmail">El. paštas</Label>
              <Input id="n-contactEmail" type="email" value={values.contactEmail} onChange={onInput("contactEmail")} maxLength={255} autoComplete="email" className="mt-1.5 bg-card" />
              <FieldError message={errors["contactEmail"]} />
            </div>
          </div>
          <div>
            <Label htmlFor="n-contactPhone">Telefonas (neprivaloma)</Label>
            <Input id="n-contactPhone" type="tel" value={values.contactPhone} onChange={onInput("contactPhone")} maxLength={30} autoComplete="tel" className="mt-1.5 bg-card" />
            <FieldError message={errors["contactPhone"]} />
          </div>
        </fieldset>

        <Button type="submit" size="lg" className="w-full">
          Pateikti skelbimą
        </Button>
      </form>
    </div>
  );
}
