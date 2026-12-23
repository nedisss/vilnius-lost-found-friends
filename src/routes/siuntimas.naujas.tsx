import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Lock } from "lucide-react";
import { useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";

import { FieldError, ListingImage } from "@/components/lf/bits";
import { IntegrationNotice } from "@/components/lf/extras";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { COUNTRIES, districtLabel, type CountryId } from "@/lib/lf/constants";
import { pageMeta } from "@/lib/lf/meta";
import { createShippingRequest, isMine, usePublicListings } from "@/lib/lf/store";
import { fieldErrors, shippingSchema } from "@/lib/lf/validation";

export const Route = createFileRoute("/siuntimas/naujas")({
  validateSearch: (search: Record<string, unknown>): { listing?: string } => {
    const listing = search["listing"];
    return typeof listing === "string" && listing ? { listing } : {};
  },
  head: () => ({
    meta: [
      ...pageMeta("Siuntimo užklausa – Lost&Found AI", "Pateikite užklausą dėl rasto daikto siuntimo į kitą šalį. Adresas ir kontaktai lieka privatūs."),
      { name: "robots", content: "noindex" },
    ],
  }),
  component: NewShippingPage,
});

const EMPTY = {
  destinationCountry: "",
  recipientName: "",
  addressLine: "",
  city: "",
  postalCode: "",
  email: "",
  phone: "",
  note: "",
};

function NewShippingPage() {
  const { listing: listingId } = Route.useSearch();
  const navigate = useNavigate();
  const listings = usePublicListings();
  const listing = listings.find((l) => l.id === listingId);
  const [values, setValues] = useState(EMPTY);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (key: keyof typeof EMPTY) => (value: string) => setValues((v) => ({ ...v, [key]: value }));
  const onInput = (key: keyof typeof EMPTY) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(key)(e.target.value);

  if (!listing || listing.type !== "found" || listing.status !== "approved" || isMine(listing)) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <h1 className="text-3xl font-bold">Pirmiausia pasirinkite rastą daiktą</h1>
        <p className="mt-2 text-muted-foreground">
          Siuntimo užklausą galima pateikti tik dėl kito žmogaus paskelbto rasto daikto. Atidarykite skelbimą ir pasirinkite „Siųsti į užsienį“.
        </p>
        <Button asChild className="mt-6">
          <Link to="/skelbimai" search={{ type: "found" }}>
            Rasti daiktai
          </Link>
        </Button>
      </div>
    );
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!listing) return;
    const parsed = shippingSchema.safeParse({ ...values, consent });
    if (!parsed.success) {
      const found = fieldErrors(parsed.error);
      setErrors(found);
      toast.error("Patikrinkite pažymėtus laukus");
      const first = Object.keys(found)[0];
      if (first) document.getElementById(`s-${first}`)?.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    const d = parsed.data;
    const id = createShippingRequest({
      listingId: listing.id,
      destinationCountry: d.destinationCountry as CountryId,
      recipientName: d.recipientName,
      addressLine: d.addressLine,
      city: d.city,
      postalCode: d.postalCode,
      email: d.email,
      phone: d.phone,
      ...(d.note ? { note: d.note } : {}),
    });
    if (!id) {
      toast.error("Užklausos pateikti nepavyko");
      return;
    }
    toast.success("Siuntimo užklausa pateikta", {
      description: "Siunta dar neužsakyta – ji bus užsakyta tik tada, kai ją patvirtins kurjeris.",
    });
    void navigate({ to: "/siuntimas/$id", params: { id } });
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Link to="/skelbimai/$id" params={{ id: listing.id }} className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden="true" />
        Atgal į skelbimą
      </Link>
      <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">Siuntimo į užsienį užklausa</h1>
      <p className="mt-2 text-muted-foreground">Užklausą gaus daikto radėjas. Dėl detalių susitarsite privačiame pokalbyje.</p>

      <div className="mt-6 grid grid-cols-[5rem_minmax(0,1fr)] items-center gap-4 rounded-2xl border bg-card p-4 shadow-soft">
        <div className="aspect-square overflow-hidden rounded-xl">
          <ListingImage listing={listing} />
        </div>
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Siunčiamas daiktas</p>
          <p className="truncate font-semibold">{listing.title}</p>
          <p className="text-sm text-muted-foreground">Iš: Lietuva, Vilnius ({districtLabel(listing.district)})</p>
        </div>
      </div>

      <IntegrationNotice title="Tai užklausa, o ne siuntos užsakymas" className="mt-4">
        <p>Kurjerių sistemos dar neprijungtos, todėl kainos ir terminai nerodomi, o siunta nebus užsakyta automatiškai.</p>
      </IntegrationNotice>

      <form onSubmit={onSubmit} noValidate className="mt-6 space-y-6">
        <fieldset className="space-y-5 rounded-2xl border bg-secondary/60 p-5">
          <legend className="flex items-center gap-2 px-1 font-display text-lg font-semibold">
            <Lock className="size-4" aria-hidden="true" />
            Pristatymo adresas ir kontaktai (privatu)
          </legend>
          <p className="text-sm text-muted-foreground">
            Šių duomenų viešai nerodome ir radėjui neatskleidžiame. Jie bus perduoti tik kurjeriui, kurį pasirinksite.
          </p>

          <div>
            <Label htmlFor="s-destinationCountry">Šalis, į kurią siųsti</Label>
            <Select value={values.destinationCountry} onValueChange={set("destinationCountry")}>
              <SelectTrigger id="s-destinationCountry" className="mt-1.5 w-full bg-card">
                <SelectValue placeholder="Pasirinkite šalį" />
              </SelectTrigger>
              <SelectContent>
                {COUNTRIES.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={errors["destinationCountry"]} />
          </div>
          <div>
            <Label htmlFor="s-recipientName">Gavėjo vardas ir pavardė</Label>
            <Input id="s-recipientName" value={values.recipientName} onChange={onInput("recipientName")} maxLength={100} autoComplete="name" className="mt-1.5 bg-card" />
            <FieldError message={errors["recipientName"]} />
          </div>
          <div>
            <Label htmlFor="s-addressLine">Gatvė, namas, butas</Label>
            <Input id="s-addressLine" value={values.addressLine} onChange={onInput("addressLine")} maxLength={200} autoComplete="street-address" className="mt-1.5 bg-card" />
            <FieldError message={errors["addressLine"]} />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="s-city">Miestas</Label>
              <Input id="s-city" value={values.city} onChange={onInput("city")} maxLength={100} autoComplete="address-level2" className="mt-1.5 bg-card" />
              <FieldError message={errors["city"]} />
            </div>
            <div>
              <Label htmlFor="s-postalCode">Pašto kodas</Label>
              <Input id="s-postalCode" value={values.postalCode} onChange={onInput("postalCode")} maxLength={12} autoComplete="postal-code" className="mt-1.5 bg-card" />
              <FieldError message={errors["postalCode"]} />
            </div>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <Label htmlFor="s-email">El. paštas</Label>
              <Input id="s-email" type="email" value={values.email} onChange={onInput("email")} maxLength={255} autoComplete="email" className="mt-1.5 bg-card" />
              <FieldError message={errors["email"]} />
            </div>
            <div>
              <Label htmlFor="s-phone">Telefonas</Label>
              <Input id="s-phone" type="tel" value={values.phone} onChange={onInput("phone")} maxLength={30} autoComplete="tel" className="mt-1.5 bg-card" />
              <FieldError message={errors["phone"]} />
            </div>
          </div>
        </fieldset>

        <div>
          <Label htmlFor="s-note">Pastaba radėjui (neprivaloma)</Label>
          <Textarea id="s-note" value={values.note} onChange={onInput("note")} maxLength={500} rows={3} placeholder="Pvz., kaip supakuoti daiktą. Adreso čia nerašykite." className="mt-1.5" />
          <FieldError message={errors["note"]} />
        </div>

        <div id="s-consent">
          <div className="flex items-start gap-2.5">
            <Checkbox id="s-consent-box" checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" />
            <Label htmlFor="s-consent-box" className="text-sm font-normal leading-snug">
              Sutinku, kad mano adresas ir kontaktai būtų perduoti pasirinktam kurjeriui, ir suprantu, kad siunta bus užsakyta tik kurjeriui ją patvirtinus.
            </Label>
          </div>
          <FieldError message={errors["consent"]} />
        </div>

        <Button type="submit" size="lg" className="w-full">
          Pateikti siuntimo užklausą
        </Button>
      </form>
    </div>
  );
}
