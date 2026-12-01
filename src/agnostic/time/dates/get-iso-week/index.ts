import { getWeekThursday } from '../get-week-thursday/index.js'

/**
 * Breaks a date down into its ISO-8601 week coordinates: the week-numbering year and
 * the week number within it, Monday-based, week 1 being the one holding the year's
 * first Thursday. The week-year differs from the calendar year for a handful of days
 * each year — December 29th–31st can fall in week 1 of the *next* year, January 1st–3rd
 * in week 52/53 of the *previous* one — which is why a native `<input type="week">`'s
 * value needs this and not `getFullYear()`.
 *
 * @param date - The date to read, in the runtime's local timezone — a `Date` carries no
 * timezone of its own, same as the rest of this family.
 * @returns The week-numbering year and the week number, 1 through 53.
 * @see {@link isoWeekToDate} — the reverse, a week's own Monday.
 *
 * @example
 * getIsoWeek(new Date(2026, 0, 1))    // => { isoWeekYear: 2026, isoWeekNumber: 1 }
 * getIsoWeek(new Date(2025, 11, 29))  // => { isoWeekYear: 2026, isoWeekNumber: 1 }
 */
export function getIsoWeek (date: Date): IsoWeek {
  const thursday = getWeekThursday(date)
  const firstThursdayOfYear = getWeekThursday(new Date(thursday.getFullYear(), 0, 4))
  const isoWeekNumber = Math.round((thursday.getTime() - firstThursdayOfYear.getTime()) / (7 * 24 * 60 * 60 * 1000)) + 1
  return { isoWeekYear: thursday.getFullYear(), isoWeekNumber }
}

/** The week-numbering year and the week number within it, 1 through 53. */
export type IsoWeek = {
  isoWeekYear: number
  isoWeekNumber: number
}
