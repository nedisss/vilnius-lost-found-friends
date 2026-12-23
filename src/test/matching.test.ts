import { describe, expect, it } from "vitest";

import { DEMO_STATE } from "@/lib/lf/demo-data";
import { MAX_CONFIDENCE, findMatches, scoreMatch } from "@/lib/lf/matching";
import type { Listing } from "@/lib/lf/types";
import { containsContactDetails, listingSchema } from "@/lib/lf/validation";

const base: Listing = {
  id: "a",
  type: "lost",
  category: "pinigine",
  title: "Pamesta juoda odinė piniginė",
  description: "Juoda odinė piniginė su banko kortelėmis",
  color: "juoda",
  district: "senamiestis",
  date: "2026-12-18",
  status: "approved",
  ownerId: "u1",
  createdAt: "2026-12-18T10:00:00.000Z",
};
const found: Listing = { ...base, id: "b", type: "found", title: "Rasta juoda odinė piniginė", date: "2026-12-19", ownerId: "u2" };

describe("match suggestions", () => {
  it("rates the same type, colour, description, district and close dates as a strong suggestion", () => {
    expect(scoreMatch(base, found)?.level).toBe("high");
  });

  it("never presents a match as proof: confidence stays below 100", () => {
    const identical = scoreMatch(base, { ...found, title: base.title, date: base.date });
    expect(identical?.confidence).toBe(MAX_CONFIDENCE);
    expect(MAX_CONFIDENCE).toBeLessThan(100);
  });

  it("does not pair different item types", () => {
    expect(scoreMatch(base, { ...found, category: "raktai" })).toBeNull();
  });

  it("does not pair an item found well before it was lost", () => {
    expect(scoreMatch(base, { ...found, date: "2026-12-10" })).toBeNull();
  });

  it("scores lower when colour and district differ", () => {
    const strong = scoreMatch(base, found);
    const weak = scoreMatch(base, { ...found, color: "raudona", district: "pilaite" });
    expect(weak?.confidence ?? 0).toBeLessThan(strong?.confidence ?? 0);
  });

  it("only pairs lost listings with found listings", () => {
    for (const m of findMatches(DEMO_STATE.listings)) {
      expect(m.lost.type).toBe("lost");
      expect(m.found.type).toBe("found");
    }
  });
});

describe("privacy", () => {
  it("keeps contact details and exact locations out of public listings", () => {
    for (const listing of DEMO_STATE.listings) {
      const keys = Object.keys(listing);
      for (const k of ["contactName", "contactEmail", "contactPhone", "exactLocation"]) {
        expect(keys).not.toContain(k);
      }
    }
  });

  it("rejects phone numbers and e-mail addresses in public listing text", () => {
    expect(containsContactDetails("Skambinkite +370 600 12345")).toBe(true);
    expect(containsContactDetails("rašykite vardas@example.com")).toBe(true);
    expect(containsContactDetails("Juoda piniginė, pamesta gruodžio 18 d.")).toBe(false);
    const result = listingSchema.safeParse({
      type: "lost",
      title: "Pamesta piniginė",
      category: "pinigine",
      color: "juoda",
      description: "Radus skambinti 8 600 12345, atsilyginsiu",
      district: "senamiestis",
      exactLocation: "",
      date: "2026-12-18",
      contactName: "Ona",
      contactEmail: "ona@example.com",
      contactPhone: "",
    });
    expect(result.success).toBe(false);
  });
});
