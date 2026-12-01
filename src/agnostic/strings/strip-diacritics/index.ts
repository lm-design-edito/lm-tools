// \p{M} is every Unicode mark a decomposition can split a letter into (Mn/Mc/Me),
// not just the Latin combining-diacriticals block — broader than the strict letter+
// accent case this function is named for, but never wrong for it.
const MARK = /\p{M}/gv
const BASE_FOLLOWED_BY_MARKS = /\P{M}\p{M}+/gv

/**
 * Strips diacritical marks from every letter that carries one, through Unicode
 * decomposition. By default each letter falls back to its base form — "é" becomes
 * "e", "ñ" becomes "n". `remove: true` drops the accented character outright
 * instead of falling back to it — "é" vanishes rather than becoming "e". Case and
 * punctuation are untouched either way, the caller's own business, same as every
 * other string utility here.
 *
 * @param string - The input string to fold.
 * @param remove - Drops an accented character entirely rather than folding it to
 * its base letter. Defaults to `false`.
 * @returns The same string, every diacritic stripped.
 *
 * @example
 * stripDiacritics('yé-yé')
 * // => 'ye-ye'
 *
 * @example
 * stripDiacritics('yé-yé', true)
 * // => 'y-y'
 *
 * @example
 * stripDiacritics('Île-de-France')
 * // => 'Ile-de-France'
 */
export function stripDiacritics (string: string, remove = false): string {
  const decomposed = string.normalize('NFD')
  return remove
    ? decomposed.replace(BASE_FOLLOWED_BY_MARKS, '')
    : decomposed.replace(MARK, '')
}
