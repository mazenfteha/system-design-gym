export const ALPHABET =
  "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";

// Writes a whole number, 0 or greater, in base62. Example: 125 -> "21"
export function toBase62(n: number): string {
  if (n < 0) {
    throw new Error("Cannot convert negative numbers to base62");
  }
  if (n === 0) {
    return ALPHABET[0] ?? "";
  }

  let result = "";
  while (n > 0) {
    const remainder = n % 62;
    result = ALPHABET[remainder] + result;
    n = Math.floor(n / 62);
  }
  return result;
}
