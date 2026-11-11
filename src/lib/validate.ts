export function requireNonEmptyString(
  value: unknown,
  name: string,
): string | Response {
  if (typeof value !== "string" || value.trim().length === 0) {
    return new Response(`${name} is required`, { status: 400 });
  }

  return value;
}
