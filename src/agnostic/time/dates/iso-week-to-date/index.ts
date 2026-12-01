import { getWeekThursday } from '../get-week-thursday/index.js'

/**
 * The Monday of a given ISO-8601 week — the reverse of `getIsoWeek`, and what a native
 * `<input type="week">`'s value resolves to.
 *
 * @param isoWeekYear - The week-numbering year, as read by `getIsoWeek` — not
 * necessarily the calendar year of the date returned.
 * @param isoWeekNumber - The week number within it, 1 through 53.
 * @returns The Monday that opens that week, at midnight local time.
 * @see {@link getIsoWeek} — the reverse direction.
 *
 * @example
 * isoWeekToDate(2026, 1) // => Monday, December 29th 2025
 */
export function isoWeekToDate (isoWeekYear: number, isoWeekNumber: number): Date {
  // Jan 4th is always in week 1, by definition — its own Monday is week 1's.
  const week1Monday = getWeekThursday(new Date(isoWeekYear, 0, 4))
  week1Monday.setDate(week1Monday.getDate() - 3 + (isoWeekNumber - 1) * 7)
  return week1Monday
}
