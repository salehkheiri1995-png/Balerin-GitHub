export function normalizeDigits(value: string) {
  return value.trim().replace(/[۰-۹٠-٩]/g, (c) => String(c.charCodeAt(0) & 15));
}
export function identifier(value: string) {
  const input = normalizeDigits(value);
  if (input.includes("@")) return input.toLowerCase();
  return input
    .replace(/[\s()-]/g, "")
    .replace(/^(?:\+98|0098|98|0)?(9\d{9})$/, "0$1");
}
