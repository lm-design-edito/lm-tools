import { getWeekThursday } from '../get-week-thursday/index.js'

/**
 * The ISO-8601 week-numbering year a date falls in — not always its calendar year, see
 * {@link getIsoWeek}. Reach for this over `getIsoWeek` when only the year is wanted:
 * the week number needs a second Thursday (the year's first) to count from, which this
 * has no use for.
 *
 * @param date - The date to read, in the runtime's local timezone.
 * @returns The week-numbering year.
 * @see {@link getIsoWeek} — year and week number together.
 *
 * @example
 * getIsoWeekYear(new Date(2025, 11, 29)) // => 2026
 */
export function getIsoWeekYear (date: Date): number {
  return getWeekThursday(date).getFullYear()
}
