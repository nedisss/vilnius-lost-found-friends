const MONTHS_GENITIVE = [
  "sausio", "vasario", "kovo", "balandžio", "gegužės", "birželio",
  "liepos", "rugpjūčio", "rugsėjo", "spalio", "lapkričio", "gruodžio",
];

/** "2026-12-18" (or a full ISO timestamp) -> "gruodžio 18 d." */
export function formatDate(value: string): string {
  const [, m, d] = value.slice(0, 10).split("-");
  const month = MONTHS_GENITIVE[Number(m) - 1];
  if (!month || !d) return value;
  return `${month} ${Number(d)} d.`;
}

export function todayIso(): string {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
}

/** Whole days from a to b (positive when b is later). */
export function daysBetween(a: string, b: string): number {
  const ms = Date.parse(`${b.slice(0, 10)}T00:00:00Z`) - Date.parse(`${a.slice(0, 10)}T00:00:00Z`);
  return Math.round(ms / 86_400_000);
}
