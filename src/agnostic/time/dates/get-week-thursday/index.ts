/**
 * The Thursday of the same Monday-based week as `date`, local time — the anchor every
 * ISO-8601 week calculation reduces to, since a week belongs to whichever year its
 * Thursday falls in.
 *
 * @param date - Any date within the week.
 * @returns That week's Thursday, at midnight local time.
 * @see {@link getIsoWeek}, {@link isoWeekToDate} — the two consumers this exists for.
 *
 * @example
 * getWeekThursday(new Date(2025, 11, 29)) // => Thursday, January 1st 2026
 */
export function getWeekThursday (date: Date): Date {
  const sundayAsZero = date.getDay()
  const dayOfWeek = sundayAsZero === 0 ? 7 : sundayAsZero
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - dayOfWeek + 4)
}
