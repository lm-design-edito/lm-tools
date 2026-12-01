import { describe, it, expect } from 'vitest'
import { getIsoWeek } from './index.js'

describe('getIsoWeek', () => {
  it('numbers the first week of a year starting on its own Thursday', () => {
    expect(getIsoWeek(new Date(2026, 0, 1))).toEqual({ isoWeekYear: 2026, isoWeekNumber: 1 })
  })

  it('pulls a late-December Monday into week 1 of the next year', () => {
    expect(getIsoWeek(new Date(2025, 11, 29))).toEqual({ isoWeekYear: 2026, isoWeekNumber: 1 })
  })

  it('leaves the Sunday just before in the last week of the previous year', () => {
    expect(getIsoWeek(new Date(2025, 11, 28))).toEqual({ isoWeekYear: 2025, isoWeekNumber: 52 })
  })

  it('gives early January a week number in the year it precedes', () => {
    expect(getIsoWeek(new Date(2027, 0, 1))).toEqual({ isoWeekYear: 2026, isoWeekNumber: 53 })
  })

  it('reaches a 53rd week in a year that has one', () => {
    expect(getIsoWeek(new Date(2026, 11, 28))).toEqual({ isoWeekYear: 2026, isoWeekNumber: 53 })
  })

  it('numbers every day of a week the same, Monday through Sunday', () => {
    // Monday December 29th 2025 through Sunday January 4th 2026 — week 1 of 2026,
    // crossing the month and the calendar year without crossing the week-year.
    for (let offset = 0; offset <= 6; offset++) {
      const date = new Date(2025, 11, 29 + offset)
      expect(getIsoWeek(date)).toEqual({ isoWeekYear: 2026, isoWeekNumber: 1 })
    }
  })
})
