/* Counts how many filter values are set, to drive the FilterButton badge. */

export function countActiveFilters(...flags: Array<unknown>): number {
  return flags.filter(isSet).length;
}

export const useFilterCount = countActiveFilters;

function isSet(value: unknown): boolean {
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  if (value === undefined || value === null || value === false) return false;
  return true;
}
