import { describe, it, expect } from 'vitest'
import { getIsoWeekYear } from './index.js'

describe('getIsoWeekYear', () => {
  it('matches the calendar year away from a year boundary', () => {
    expect(getIsoWeekYear(new Date(2026, 5, 15))).toBe(2026)
  })

  it('pulls late December into the next week-year', () => {
    expect(getIsoWeekYear(new Date(2025, 11, 29))).toBe(2026)
    expect(getIsoWeekYear(new Date(2025, 11, 31))).toBe(2026)
  })

  it('pulls early January back into the previous week-year', () => {
    expect(getIsoWeekYear(new Date(2027, 0, 1))).toBe(2026)
  })

  it('leaves a year with no boundary week unaffected', () => {
    expect(getIsoWeekYear(new Date(2026, 0, 1))).toBe(2026)
    expect(getIsoWeekYear(new Date(2026, 11, 28))).toBe(2026)
  })
})
