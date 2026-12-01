import { describe, it, expect } from 'vitest'
import { getIsoWeek } from '../get-iso-week/index.js'
import { isoWeekToDate } from './index.js'

describe('isoWeekToDate', () => {
  it('reaches the Monday of a week entirely inside its own year', () => {
    expect(isoWeekToDate(2026, 25)).toEqual(new Date(2026, 5, 15))
  })

  it('reaches into the previous calendar year for week 1', () => {
    expect(isoWeekToDate(2026, 1)).toEqual(new Date(2025, 11, 29))
  })

  it('reaches into the next calendar year for a year-end 53rd week', () => {
    expect(isoWeekToDate(2026, 53)).toEqual(new Date(2026, 11, 28))
  })

  it('always lands at midnight', () => {
    const monday = isoWeekToDate(2026, 1)
    expect(monday.getHours()).toBe(0)
    expect(monday.getMinutes()).toBe(0)
    expect(monday.getSeconds()).toBe(0)
    expect(monday.getMilliseconds()).toBe(0)
  })

  it('round-trips through getIsoWeek for every week of a year with 53', () => {
    for (let week = 1; week <= 53; week++) {
      expect(getIsoWeek(isoWeekToDate(2026, week))).toEqual({ isoWeekYear: 2026, isoWeekNumber: week })
    }
  })
})
