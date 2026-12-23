import { useState, type FormEvent } from "react";
import { Lock, Send } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { sendMessage } from "@/lib/lf/store";
import type { Listing } from "@/lib/lf/types";
import { fieldErrors, messageSchema } from "@/lib/lf/validation";
import { FieldError } from "./bits";

const EMPTY = { senderName: "", senderEmail: "", senderPhone: "", body: "" };

/** Lets a visitor write to a listing's owner without either side seeing the other's contacts publicly. */
export function ContactDialog({ listing }: { listing: Listing }) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState(EMPTY);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const set = (key: keyof typeof EMPTY) => (e: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = messageSchema.safeParse({ ...values, consent });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    const { senderName, senderEmail, senderPhone, body } = parsed.data;
    sendMessage({
      listingId: listing.id,
      senderName,
      senderEmail,
      body,
      ...(senderPhone ? { senderPhone } : {}),
    });
    setValues(EMPTY);
    setConsent(false);
    setErrors({});
    setOpen(false);
    toast.success("Žinutė išsiųsta", {
      description: "Skelbimo autorius ją gaus per platformą ir galės jums atsakyti.",
    });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="lg" className="w-full">
          <Send aria-hidden="true" />
          {listing.type === "found" ? "Tai mano daiktas – susisiekti" : "Radau šį daiktą – susisiekti"}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Parašykite skelbimo autoriui</DialogTitle>
          <DialogDescription>„{listing.title}“</DialogDescription>
        </DialogHeader>
        <div className="flex gap-2.5 rounded-xl bg-found-soft p-3 text-sm text-found-ink">
          <Lock className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>
            Autoriaus kontaktai jums nerodomi. Jūsų kontaktus matys tik šio skelbimo autorius – viešai jie niekur
            neskelbiami.
          </p>
        </div>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="c-name">Vardas</Label>
            <Input id="c-name" value={values.senderName} onChange={set("senderName")} maxLength={80} autoComplete="given-name" className="mt-1.5" />
            <FieldError message={errors["senderName"]} />
          </div>
          <div>
            <Label htmlFor="c-email">El. paštas</Label>
            <Input id="c-email" type="email" value={values.senderEmail} onChange={set("senderEmail")} maxLength={255} autoComplete="email" className="mt-1.5" />
            <FieldError message={errors["senderEmail"]} />
          </div>
          <div>
            <Label htmlFor="c-phone">Telefonas (neprivaloma)</Label>
            <Input id="c-phone" type="tel" value={values.senderPhone} onChange={set("senderPhone")} maxLength={30} autoComplete="tel" className="mt-1.5" />
            <FieldError message={errors["senderPhone"]} />
          </div>
          <div>
            <Label htmlFor="c-body">Žinutė</Label>
            <Textarea
              id="c-body"
              value={values.body}
              onChange={set("body")}
              maxLength={1000}
              rows={4}
              placeholder={
                listing.type === "found"
                  ? "Apibūdinkite daiktą taip, kad būtų aišku, jog jis jūsų (pvz., kas viduje, išskirtinės žymės)."
                  : "Parašykite, kur ir kada radote daiktą."
              }
              className="mt-1.5"
            />
            <FieldError message={errors["body"]} />
          </div>
          <div>
            <div className="flex items-start gap-2.5">
              <Checkbox id="c-consent" checked={consent} onCheckedChange={(v) => setConsent(v === true)} className="mt-0.5" />
              <Label htmlFor="c-consent" className="text-sm font-normal leading-snug">
                Sutinku, kad mano vardas ir kontaktai būtų perduoti šio skelbimo autoriui.
              </Label>
            </div>
            <FieldError message={errors["consent"]} />
          </div>
          <Button type="submit" className="w-full" size="lg">
            Siųsti žinutę
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
