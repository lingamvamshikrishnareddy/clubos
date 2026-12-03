import type { SportId } from "@clubos/core";

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const ALLOWED_SPORTS: readonly SportId[] = [
  "soccer",
  "american_football",
  "baseball",
  "basketball",
  "ice_hockey",
  "cricket",
];

export function isUuid(value: string | null | undefined): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

export function parseUuid(value: string | string[] | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return UUID_REGEX.test(trimmed) ? trimmed.toLowerCase() : null;
}

export function parseSportId(value: string | string[] | undefined): SportId | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return ALLOWED_SPORTS.includes(trimmed as SportId) ? (trimmed as SportId) : null;
}

export function parseSearchQuery(value: string | string[] | undefined, maxLength = 64): string {
  if (typeof value !== "string") return "";
  // Strip control characters and clamp length to prevent oversized ILIKE patterns.
  return value
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim()
    .slice(0, maxLength);
}

export function parseSafeKey(value: string | string[] | undefined, maxLength = 48): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLength) return null;
  return /^[a-z0-9_]+$/i.test(trimmed) ? trimmed : null;
}
