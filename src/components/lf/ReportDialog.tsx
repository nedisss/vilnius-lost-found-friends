import { useState, type FormEvent } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { REPORT_REASONS, type ReportReasonId } from "@/lib/lf/constants";
import { createReport } from "@/lib/lf/store";
import { fieldErrors, reportSchema } from "@/lib/lf/validation";
import { FieldError } from "./bits";

export function ReportDialog({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = reportSchema.safeParse({ reason, details });
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }
    createReport({
      listingId,
      reason: parsed.data.reason as ReportReasonId,
      ...(parsed.data.details ? { details: parsed.data.details } : {}),
    });
    setReason("");
    setDetails("");
    setErrors({});
    setOpen(false);
    toast.success("Ačiū, pranešimas gautas", { description: "Moderatoriai peržiūrės šį skelbimą." });
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-muted-foreground">
          <Flag aria-hidden="true" />
          Pranešti apie skelbimą
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Pranešti apie skelbimą</DialogTitle>
          <DialogDescription>Pranešimą matys tik moderatoriai.</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="r-reason">Priežastis</Label>
            <Select value={reason} onValueChange={setReason}>
              <SelectTrigger id="r-reason" className="mt-1.5 w-full">
                <SelectValue placeholder="Pasirinkite priežastį" />
              </SelectTrigger>
              <SelectContent>
                {REPORT_REASONS.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={errors["reason"]} />
          </div>
          <div>
            <Label htmlFor="r-details">Papildoma informacija (neprivaloma)</Label>
            <Textarea id="r-details" value={details} onChange={(e) => setDetails(e.target.value)} maxLength={500} rows={3} className="mt-1.5" />
            <FieldError message={errors["details"]} />
          </div>
          <Button type="submit" className="w-full">
            Siųsti pranešimą
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
