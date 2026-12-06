/* Date range helpers for the reports screen: the quick presets over the local
   calendar and the label formats the selected period is shown with. */

export type RangePresetId = "today" | "7d" | "30d" | "month";

export interface DateRange {
  from: string;
  to: string;
}

export interface RangePreset {
  id: RangePresetId;
  label: string;
}

const LOCALE = "es-EC";

export const RANGE_PRESETS: RangePreset[] = [
  { id: "today", label: "Hoy" },
  { id: "7d", label: "7 días" },
  { id: "30d", label: "30 días" },
  { id: "month", label: "Mes actual" },
];

export function toDateInput(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function startOfToday(): Date {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return today;
}

function daysBefore(today: Date, days: number): Date {
  const date = new Date(today);
  date.setDate(date.getDate() - days);
  return date;
}

export function presetRange(id: RangePresetId): DateRange {
  const today = startOfToday();

  switch (id) {
    case "today":
      return { from: toDateInput(today), to: toDateInput(today) };
    case "7d":
      return { from: toDateInput(daysBefore(today, 6)), to: toDateInput(today) };
    case "30d":
      return { from: toDateInput(daysBefore(today, 29)), to: toDateInput(today) };
    case "month":
      return {
        from: toDateInput(new Date(today.getFullYear(), today.getMonth(), 1)),
        to: toDateInput(today),
      };
  }
}

export function matchPreset(range: DateRange): RangePresetId | null {
  const match = RANGE_PRESETS.find((preset) => {
    const candidate = presetRange(preset.id);
    return candidate.from === range.from && candidate.to === range.to;
  });
  return match ? match.id : null;
}

export function formatRangeDate(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return value;
  return new Intl.DateTimeFormat(LOCALE, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

export function shortPeriodLabel(period: string): string {
  const [, month, day] = period.split("-");
  return month && day ? `${day}/${month}` : period;
}
