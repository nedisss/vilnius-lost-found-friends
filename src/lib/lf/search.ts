/** Reads the named string params from raw URL search, dropping empty ones. */
export function pickSearch<K extends string>(
  search: Record<string, unknown>,
  keys: readonly K[],
): Partial<Record<K, string>> {
  const out: Partial<Record<K, string>> = {};
  for (const key of keys) {
    const value = search[key];
    if (typeof value === "string" && value) out[key] = value;
    else if (typeof value === "number") out[key] = String(value);
  }
  return out;
}
