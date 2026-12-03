export function toNumber(value: number | string | null | undefined): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = typeof value === "number" ? value : Number(value);
  return Number.isFinite(num) ? num : null;
}

export function formatMoney(
  value: number | string | null | undefined,
  currency = "USD",
  compact = true,
): string {
  const num = toNumber(value);
  if (num === null) return "—";
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.trim() || "USD",
      notation: compact && Math.abs(num) >= 10_000 ? "compact" : "standard",
      maximumFractionDigits: compact && Math.abs(num) >= 10_000 ? 1 : 0,
    }).format(num);
  } catch {
    return `${currency} ${Math.round(num).toLocaleString("en-US")}`;
  }
}

export function formatNumber(value: number | string | null | undefined, decimals = 1): string {
  const num = toNumber(value);
  if (num === null) return "—";
  return num.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toISOString().slice(0, 10);
}
