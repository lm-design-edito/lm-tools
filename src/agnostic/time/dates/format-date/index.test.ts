import { describe, it, expect } from 'vitest'
import { toPartialDate } from '../partial-date/index.js'
import { formatDate } from './index.js'
import { getDateParts } from './parts.js'

// Thursday, January 1st 2026, 15:05:09.042 — read in the runtime's own timezone,
// which is also the one the fixture is built in, so the tests hold anywhere.
const thursdayAfternoon = new Date(2026, 0, 1, 15, 5, 9, 42)

describe('formatDate', () => {
  describe('template', () => {
    it('fills a template with the parts of the date', () => {
      expect(formatDate(thursdayAfternoon, '{{YYYY}}-{{MM}}-{{DD}} {{hh}}:{{mm}} {{A}}'))
        .toBe('2026-01-01 03:05 PM')
    })

    it('keeps whatever sits outside the placeholders', () => {
      expect(formatDate(thursdayAfternoon, 'le {{D}} {{MMMM}} {{YYYY}}', 'fr'))
        .toBe('le 1 janvier 2026')
    })

    it('does not substitute a bare letter outside a placeholder', () => {
      expect(formatDate(thursdayAfternoon, 'D M Y {{D}}')).toBe('D M Y 1')
    })

    it('substitutes every occurrence of a repeated token', () => {
      expect(formatDate(thursdayAfternoon, '{{D}}/{{D}}')).toBe('1/1')
    })

    it('leaves an unknown token untouched, braces included', () => {
      expect(formatDate(thursdayAfternoon, '{{ZZ}} {{YYYY}}')).toBe('{{ZZ}} 2026')
    })
  })

  describe('padding', () => {
    it('pads the doubled tokens to two digits', () => {
      expect(formatDate(thursdayAfternoon, '{{DD}} {{MM}} {{HH}} {{hh}} {{mm}} {{ss}}'))
        .toBe('01 01 15 03 05 09')
    })

    it('leaves the bare twins unpadded', () => {
      expect(formatDate(thursdayAfternoon, '{{D}} {{M}} {{H}} {{h}} {{m}} {{s}}'))
        .toBe('1 1 15 3 5 9')
    })

    it('pads milliseconds to three digits', () => {
      expect(formatDate(thursdayAfternoon, '{{ms}}')).toBe('042')
    })

    it('truncates YY to the last two digits of the year', () => {
      expect(formatDate(thursdayAfternoon, '{{YY}}')).toBe('26')
    })

    it('pads WW to two digits, and truncates GG to the last two of the week-year', () => {
      expect(formatDate(thursdayAfternoon, '{{WW}} {{GG}}')).toBe('01 26')
    })
  })

  describe('ISO week', () => {
    it('reads week 1 off January 1st, which also opens the week-year', () => {
      expect(formatDate(thursdayAfternoon, '{{GGGG}}-W{{WW}}')).toBe('2026-W01')
    })

    it('gives a late-December Monday the next week-year, not its calendar one', () => {
      expect(formatDate(new Date(2025, 11, 29), '{{GGGG}}-W{{WW}} ({{YYYY}})')).toBe('2026-W01 (2025)')
    })

    it('leaves the bare W unpadded', () => {
      expect(formatDate(thursdayAfternoon, '{{W}}')).toBe('1')
    })
  })

  describe('12-hour clock', () => {
    it('writes midnight as 12 AM', () => {
      expect(formatDate(new Date(2026, 0, 1, 0, 30), '{{h}}:{{mm}} {{A}}')).toBe('12:30 AM')
    })

    it('writes noon as 12 PM', () => {
      expect(formatDate(new Date(2026, 0, 1, 12, 30), '{{h}}:{{mm}} {{A}}')).toBe('12:30 PM')
    })

    it('starts the afternoon back at 1', () => {
      expect(formatDate(new Date(2026, 0, 1, 13), '{{h}} {{a}}')).toBe('1 pm')
    })
  })

  describe('locales', () => {
    it('names the weekday and the month in English by default', () => {
      expect(formatDate(thursdayAfternoon, '{{dddd}} {{ddd}} {{MMMM}} {{MMM}}'))
        .toBe('Thursday Thu January Jan')
    })

    it('names them in the requested locale', () => {
      expect(formatDate(thursdayAfternoon, '{{dddd}} {{MMMM}}', 'fr')).toBe('jeudi janvier')
    })
  })

  describe('day of month', () => {
    it('reads the day number under d as well as under D', () => {
      expect(formatDate(thursdayAfternoon, '{{d}} {{D}}')).toBe('1 1')
      expect(formatDate(thursdayAfternoon, '{{dd}} {{DD}}')).toBe('01 01')
    })

    // The whole point of moving the weekday names to `ddd`/`dddd`: `{{d}}` and
    // `{{dd}}` now read as a number here and in `formatDuration` alike, and the
    // doubled form is the padded twin of the bare one everywhere.
    it('does not let the shorter spellings swallow the weekday names', () => {
      expect(formatDate(thursdayAfternoon, '{{ddd}}')).toBe('Thu')
      expect(formatDate(thursdayAfternoon, '{{dddd}}')).toBe('Thursday')
    })
  })

  describe('ordinal suffix', () => {
    it('follows the English rule', () => {
      const suffix = (day: number): string => formatDate(new Date(2026, 0, day), '{{D}}{{th}}')
      expect(suffix(1)).toBe('1st')
      expect(suffix(2)).toBe('2nd')
      expect(suffix(3)).toBe('3rd')
      expect(suffix(4)).toBe('4th')
      expect(suffix(21)).toBe('21st')
      expect(suffix(22)).toBe('22nd')
      expect(suffix(23)).toBe('23rd')
    })

    it('keeps the teens on th, where the last digit would say otherwise', () => {
      const suffix = (day: number): string => formatDate(new Date(2026, 0, day), '{{D}}{{th}}')
      expect(suffix(11)).toBe('11th')
      expect(suffix(12)).toBe('12th')
      expect(suffix(13)).toBe('13th')
    })

    it('marks only the 1st in French', () => {
      expect(formatDate(new Date(2026, 0, 1), '{{D}}{{th}}', 'fr')).toBe('1er')
      expect(formatDate(new Date(2026, 0, 2), '{{D}}{{th}}', 'fr')).toBe('2')
    })
  })

  describe('a partial date', () => {
    const template = '[[{{DD}} ]][[{{MMMM}} ]]{{YYYY}}'

    it('renders the parts it knows, and drops the groups it cannot fill', () => {
      expect(formatDate({ year: 2026, month: 3, day: 14 }, template)).toBe('14 March 2026')
      expect(formatDate({ year: 2026, month: 3 }, template)).toBe('March 2026')
      expect(formatDate({ year: 2026 }, template)).toBe('2026')
    })

    it('takes absent, null and undefined as the same unknown', () => {
      expect(formatDate({ year: 2026, month: null, day: 14 }, template)).toBe('14 2026')
      expect(formatDate({ year: 2026, month: undefined, day: 14 }, template)).toBe('14 2026')
    })

    it('drops a group over a token that needs a part the date has not got', () => {
      expect(formatDate({ year: 2026, day: 14 }, '[[{{dddd}} ]]{{YYYY}}')).toBe('2026')
      expect(formatDate({ year: 2026, month: 3, day: 14 }, '[[{{dddd}} ]]{{YYYY}}'))
        .toBe('Saturday 2026')
    })

    it('reads a meridiem off the hours, and an ordinal suffix off the day', () => {
      expect(formatDate({ hours: 21 }, '[[{{h}}{{a}}]]')).toBe('9pm')
      expect(formatDate({ day: 1 }, '[[{{D}}{{th}}]]')).toBe('1st')
      expect(formatDate({ minutes: 30 }, '[[{{h}}{{a}}]]')).toBe('')
    })

    it('renders an ungrouped token with nothing behind it as nothing', () => {
      expect(formatDate({ year: 2026 }, '{{DD}}/{{MM}}/{{YYYY}}')).toBe('//2026')
    })

    it('keeps a bracket that opens no group', () => {
      expect(formatDate({ year: 2026 }, '[[ {{YYYY}}')).toBe('[[ 2026')
      expect(formatDate({ year: 2026 }, '[{{YYYY}}]')).toBe('[2026]')
    })

    it('clamps a day its month has not got, as the rest of the family does', () => {
      expect(formatDate({ year: 2026, month: 2, day: 30 }, '{{DD}}/{{MM}}')).toBe('28/02')
    })

    it('reads a year under 100 as written', () => {
      expect(formatDate({ year: 26 }, '{{YYYY}}')).toBe('26')
    })

    it('renders a Date exactly as it did before', () => {
      const asDate = formatDate(thursdayAfternoon, '{{YYYY}}-{{MM}}-{{DD}} {{HH}}:{{mm}}')
      expect(asDate).toBe('2026-01-01 15:05')
      expect(formatDate(toPartialDate(thursdayAfternoon), '{{YYYY}}-{{MM}}-{{DD}} {{HH}}:{{mm}}'))
        .toBe(asDate)
    })
  })
})

describe('getDateParts', () => {
  describe('quantities', () => {
    it('hands over plain numbers, unpadded', () => {
      expect(getDateParts(thursdayAfternoon)).toMatchObject({
        D: 1,
        M: 1,
        YYYY: 2026,
        W: 1,
        GGGG: 2026,
        H: 15,
        h: 3,
        m: 5,
        s: 9,
        ms: 42
      })
    })

    it('numbers the months from 1, where Date numbers them from 0', () => {
      expect(getDateParts(new Date(2026, 11, 25)).M).toBe(12)
    })

    it('reaches every part under its readable name too', () => {
      const parts = getDateParts(thursdayAfternoon)
      expect(parts).toMatchObject({
        dayOfMonth: parts.D,
        shortWeekdayName: parts.ddd,
        fullWeekdayName: parts.dddd,
        monthNumber: parts.M,
        shortMonthName: parts.MMM,
        fullMonthName: parts.MMMM,
        year: parts.YYYY,
        isoWeekNumber: parts.W,
        isoWeekYear: parts.GGGG,
        hours24: parts.H,
        hours12: parts.h,
        minutes: parts.m,
        seconds: parts.s,
        milliseconds: parts.ms,
        upperCaseMeridiem: parts.A,
        lowerCaseMeridiem: parts.a,
        dayOrdinalSuffix: parts.th
      })
    })
  })

  describe('12-hour clock', () => {
    it('reads both midnight and noon as 12', () => {
      expect(getDateParts(new Date(2026, 0, 1, 0)).h).toBe(12)
      expect(getDateParts(new Date(2026, 0, 1, 12)).h).toBe(12)
    })

    it('splits the meridiem at noon', () => {
      expect(getDateParts(new Date(2026, 0, 1, 11, 59))).toMatchObject({ A: 'AM', a: 'am' })
      expect(getDateParts(new Date(2026, 0, 1, 12, 0))).toMatchObject({ A: 'PM', a: 'pm' })
    })
  })

  describe('locales', () => {
    it('localises the weekday and month names', () => {
      expect(getDateParts(thursdayAfternoon, 'fr')).toMatchObject({
        ddd: 'jeu.',
        dddd: 'jeudi',
        MMM: 'janv.',
        MMMM: 'janvier'
      })
    })

    it('falls back to English on a locale the runtime does not support', () => {
      expect(getDateParts(thursdayAfternoon, 'xx')).toMatchObject({
        dddd: 'Thursday',
        MMMM: 'January',
        th: 'st'
      })
    })

    it('leaves the ordinal suffix empty for a locale that has no rule here', () => {
      expect(getDateParts(thursdayAfternoon, 'es').th).toBe('')
    })
  })
})
