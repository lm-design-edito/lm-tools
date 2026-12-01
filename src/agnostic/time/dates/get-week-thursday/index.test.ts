import { describe, it, expect } from 'vitest'
import { getWeekThursday } from './index.js'

describe('getWeekThursday', () => {
  it('returns the same date when it already is a Thursday', () => {
    expect(getWeekThursday(new Date(2026, 0, 1))).toEqual(new Date(2026, 0, 1))
  })

  it('reaches forward from a Monday', () => {
    expect(getWeekThursday(new Date(2025, 11, 29))).toEqual(new Date(2026, 0, 1))
  })

  it('reaches backward from a Sunday', () => {
    expect(getWeekThursday(new Date(2026, 0, 4))).toEqual(new Date(2026, 0, 1))
  })

  it('drops whatever time of day the date carried', () => {
    expect(getWeekThursday(new Date(2026, 0, 1, 23, 59, 59))).toEqual(new Date(2026, 0, 1))
  })

  it('can land in the previous or next month', () => {
    expect(getWeekThursday(new Date(2026, 0, 1))).toEqual(new Date(2026, 0, 1))
    expect(getWeekThursday(new Date(2026, 1, 1))).toEqual(new Date(2026, 0, 29))
  })
})
