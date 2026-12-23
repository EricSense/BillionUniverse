export function readIntention(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}
