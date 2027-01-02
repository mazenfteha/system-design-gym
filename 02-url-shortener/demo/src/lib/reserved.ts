// Words the service uses in its own paths, so they can't be short codes.
const RESERVED = new Set(["urls", "docs", "health"]);

export function isReserved(code: string): boolean {
  return RESERVED.has(code);
}
