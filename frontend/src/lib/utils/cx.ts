/* Joins the truthy values of a class name list into one space-separated string. */

export function cx(...values: Array<string | false | null | undefined>): string {
  return values.filter((value): value is string => Boolean(value)).join(" ");
}
