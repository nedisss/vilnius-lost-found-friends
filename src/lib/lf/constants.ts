// Reference data for listings. Ids are stable keys (safe to store in a database later);
// labels are the Lithuanian texts shown to visitors.

export const CATEGORIES = [
  { id: "telefonas", label: "Telefonai" },
  { id: "pinigine", label: "Piniginės" },
  { id: "raktai", label: "Raktai" },
  { id: "dokumentai", label: "Dokumentai" },
  { id: "krepsys", label: "Krepšiai ir kuprinės" },
  { id: "drabuziai", label: "Drabužiai ir aksesuarai" },
  { id: "papuosalai", label: "Papuošalai" },
  { id: "elektronika", label: "Elektronika" },
  { id: "zaislai", label: "Žaislai" },
  { id: "gyvunai", label: "Gyvūnai" },
  { id: "kita", label: "Kita" },
] as const;
export type CategoryId = (typeof CATEGORIES)[number]["id"];

export const COLORS = [
  { id: "juoda", label: "Juoda", swatch: "#1f1f1f" },
  { id: "balta", label: "Balta", swatch: "#ffffff" },
  { id: "pilka", label: "Pilka", swatch: "#9a9a9a" },
  { id: "sidabrine", label: "Sidabrinė", swatch: "#cfd4da" },
  { id: "ruda", label: "Ruda", swatch: "#8a5a36" },
  { id: "raudona", label: "Raudona", swatch: "#d63b3b" },
  { id: "oranzine", label: "Oranžinė", swatch: "#f08a24" },
  { id: "geltona", label: "Geltona", swatch: "#f2cf3b" },
  { id: "auksine", label: "Auksinė", swatch: "#c9a227" },
  { id: "zalia", label: "Žalia", swatch: "#2f8f5b" },
  { id: "melyna", label: "Mėlyna", swatch: "#2f62c9" },
  { id: "violetine", label: "Violetinė", swatch: "#7b4fc4" },
  { id: "rozine", label: "Rožinė", swatch: "#ef8fb4" },
  { id: "marga", label: "Marga", swatch: "conic-gradient(#d63b3b, #f2cf3b, #2f8f5b, #2f62c9, #d63b3b)" },
] as const;
export type ColorId = (typeof COLORS)[number]["id"];

// Public location is only ever a district of Vilnius, never an address.
export const DISTRICTS = [
  { id: "senamiestis", label: "Senamiestis", zones: ["centras"] },
  { id: "naujamiestis", label: "Naujamiestis", zones: ["centras"] },
  { id: "uzupis", label: "Užupis", zones: ["centras"] },
  { id: "zverynas", label: "Žvėrynas", zones: ["centras", "vakarai"] },
  { id: "snipiskes", label: "Šnipiškės", zones: ["centras", "siaure"] },
  { id: "zirmunai", label: "Žirmūnai", zones: ["siaure"] },
  { id: "antakalnis", label: "Antakalnis", zones: ["siaure"] },
  { id: "verkiai", label: "Verkiai", zones: ["siaure"] },
  { id: "seskine", label: "Šeškinė", zones: ["siaures-vakarai"] },
  { id: "fabijoniskes", label: "Fabijoniškės", zones: ["siaures-vakarai"] },
  { id: "pasilaiciai", label: "Pašilaičiai", zones: ["siaures-vakarai"] },
  { id: "justiniskes", label: "Justiniškės", zones: ["siaures-vakarai", "vakarai"] },
  { id: "virsuliskes", label: "Viršuliškės", zones: ["vakarai"] },
  { id: "karoliniskes", label: "Karoliniškės", zones: ["vakarai"] },
  { id: "lazdynai", label: "Lazdynai", zones: ["vakarai"] },
  { id: "pilaite", label: "Pilaitė", zones: ["vakarai"] },
  { id: "naujininkai", label: "Naujininkai", zones: ["pietus"] },
  { id: "rasos", label: "Rasos", zones: ["pietus", "centras"] },
  { id: "naujoji-vilnia", label: "Naujoji Vilnia", zones: ["pietus"] },
] as const;
export type DistrictId = (typeof DISTRICTS)[number]["id"];

export const REPORT_REASONS = [
  { id: "asmens-duomenys", label: "Skelbime rodomi asmens duomenys" },
  { id: "netikras", label: "Netikras ar apgaulingas skelbimas" },
  { id: "reklama", label: "Reklama arba brukalas" },
  { id: "netinkamas", label: "Netinkamas turinys" },
  { id: "kita", label: "Kita priežastis" },
] as const;
export type ReportReasonId = (typeof REPORT_REASONS)[number]["id"];

export function categoryLabel(id: string): string {
  return CATEGORIES.find((c) => c.id === id)?.label ?? "Kita";
}
export function colorLabel(id: string): string {
  return COLORS.find((c) => c.id === id)?.label ?? id;
}
export function colorSwatch(id: string): string {
  return COLORS.find((c) => c.id === id)?.swatch ?? "#cccccc";
}
export function districtLabel(id: string): string {
  return DISTRICTS.find((d) => d.id === id)?.label ?? id;
}
export function reportReasonLabel(id: string): string {
  return REPORT_REASONS.find((r) => r.id === id)?.label ?? id;
}
export function isCategoryId(v: string): v is CategoryId {
  return CATEGORIES.some((c) => c.id === v);
}
export function isColorId(v: string): v is ColorId {
  return COLORS.some((c) => c.id === v);
}
export function isDistrictId(v: string): v is DistrictId {
  return DISTRICTS.some((d) => d.id === v);
}
