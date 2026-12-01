import { describe, it, expect } from 'vitest'
import { stripDiacritics } from './index.js'

describe('stripDiacritics', () => {
  it('folds an accented letter back to its base form', () => {
    expect(stripDiacritics('yé-yé')).toBe('ye-ye')
  })

  it('handles several scripts\' worth of marks in one string', () => {
    expect(stripDiacritics('Île-de-France, São Paulo')).toBe('Ile-de-France, Sao Paulo')
  })

  it('leaves a string with no diacritics untouched', () => {
    expect(stripDiacritics('six feet under')).toBe('six feet under')
  })

  it('preserves each letter\'s own case — folding it is the caller\'s job', () => {
    expect(stripDiacritics('École')).toBe('Ecole')
  })

  it('returns an empty string for an empty string', () => {
    expect(stripDiacritics('')).toBe('')
  })

  it('drops an accented character entirely when remove is true', () => {
    expect(stripDiacritics('yé-yé', true)).toBe('y-y')
  })

  it('leaves an unaccented letter alone even when remove is true', () => {
    expect(stripDiacritics('six feet under', true)).toBe('six feet under')
  })

  it('drops several accented characters in one string when remove is true', () => {
    expect(stripDiacritics('Île-de-France, São Paulo', true)).toBe('le-de-France, So Paulo')
  })
})
