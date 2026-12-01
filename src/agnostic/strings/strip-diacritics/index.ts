// Codepoints 0x300-0x36f, the combining diacritical marks block a Unicode NFD
// decomposition splits an accented letter into — built from character codes rather
// than a \u escape sequence written out, to keep the range itself exact and visible.
const COMBINING_MARKS = new RegExp(`[${String.fromCharCode(0x300)}-${String.fromCharCode(0x36f)}]`, 'gv')

/**
 * Strips diacritical marks from every letter that carries one, folding it back to its
 * base form through Unicode decomposition — "é" becomes "e", "ñ" becomes "n". Case and
 * punctuation are untouched, the caller's own business, same as every other string
 * utility here.
 *
 * @param string - The input string to fold.
 * @returns The same string, every diacritic removed.
 *
 * @example
 * stripDiacritics('yé-yé')
 * // => 'ye-ye'
 *
 * @example
 * stripDiacritics('Île-de-France')
 * // => 'Ile-de-France'
 */
export function stripDiacritics (string: string): string {
  return string.normalize('NFD').replace(COMBINING_MARKS, '')
}
