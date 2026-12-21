import {
  useEffect,
  useState
} from 'react'
import type { ReducedMotionBehavior } from './types.js'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

/**
 * Whether a component should behave in reduced motion, given its
 * {@link ReducedMotionBehavior} and the reader's preference. Follows the preference when
 * it changes while the page is open.
 *
 * @param reducedMotionBehavior - How the preference is answered. Defaults to `'respect'`.
 * @returns `true` when the component should reduce its motion.
 */
export function useReducedMotion (reducedMotionBehavior: ReducedMotionBehavior = 'respect'): boolean {
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(readPreference)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mediaQueryList = window.matchMedia(REDUCED_MOTION_QUERY)
    const handleChange = (): void => setPrefersReducedMotion(mediaQueryList.matches)
    handleChange()
    mediaQueryList.addEventListener('change', handleChange)
    return (): void => mediaQueryList.removeEventListener('change', handleChange)
  }, [])

  if (reducedMotionBehavior === 'always') return true
  if (reducedMotionBehavior === 'ignore') return false
  return prefersReducedMotion
}

function readPreference (): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}
