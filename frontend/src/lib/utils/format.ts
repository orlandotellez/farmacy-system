/* Locale-aware formatters for currency, numbers and dates shared by every
   screen, built on Intl and safe against missing or invalid values. */

const DEFAULT_LOCALE = "es-EC";
const EMPTY_VALUE = "—";

function toDate(iso: string | null | undefined): Date | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : date;
}

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

export function formatCurrency(
  value: number,
  currency = "USD",
  locale = DEFAULT_LOCALE,
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatNumber(
  value: number,
  locale = DEFAULT_LOCALE,
  options?: Intl.NumberFormatOptions,
): string {
  return new Intl.NumberFormat(locale, options).format(value);
}

export function formatDate(iso: string | null | undefined, locale = DEFAULT_LOCALE): string {
  const date = toDate(iso);
  if (!date) return EMPTY_VALUE;
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(iso: string | null | undefined, locale = DEFAULT_LOCALE): string {
  const date = toDate(iso);
  if (!date) return EMPTY_VALUE;
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function formatRelativeDay(iso: string | null | undefined, locale = DEFAULT_LOCALE): string {
  const date = toDate(iso);
  if (!date) return EMPTY_VALUE;

  const differenceInDays = Math.round((startOfDay(new Date()) - startOfDay(date)) / 86_400_000);

  if (differenceInDays === 0) return "Hoy";
  if (differenceInDays === 1) return "Ayer";
  if (differenceInDays === -1) return "Mañana";
  return formatDate(iso, locale);
}
