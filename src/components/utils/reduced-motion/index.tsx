import {
  createContext,
  useContext,
  useEffect,
  useState,
  type FunctionComponent,
  type PropsWithChildren
} from 'react'
import type {
  ReducedMotionBehavior,
  ReducedMotionState
} from './types.js'

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)'

const ReducedMotionContext = createContext<ReducedMotionBehavior | undefined>(undefined)

/**
 * Resolves how a component answers the user's reduced-motion preference: its own
 * behavior, else the nearest {@link ReducedMotionProvider}'s, else `'respect'`. Follows
 * the preference when it changes while the page is open.
 *
 * @param reducedMotionBehavior - The component's own behavior, when it was given one.
 * @returns Whether reduced motion applies, and whether a controlling prop may still
 * start motion.
 */
export function useReducedMotion (reducedMotionBehavior?: ReducedMotionBehavior): ReducedMotionState {
  const providedBehavior = useContext(ReducedMotionContext)
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(readPreference)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const mediaQueryList = window.matchMedia(REDUCED_MOTION_QUERY)
    const handleChange = (): void => setPrefersReducedMotion(mediaQueryList.matches)
    handleChange()
    mediaQueryList.addEventListener('change', handleChange)
    return (): void => mediaQueryList.removeEventListener('change', handleChange)
  }, [])

  const behavior = reducedMotionBehavior ?? providedBehavior ?? 'respect'
  const isReducedMotion = behavior === 'always' || behavior === 'always-strict'
    || ((behavior === 'respect' || behavior === 'strict') && prefersReducedMotion)
  const isStrict = behavior === 'strict' || behavior === 'always-strict'
  return {
    isReducedMotion,
    isControlledMotionAllowed: !isReducedMotion || !isStrict
  }
}

/**
 * Sets the reduced-motion behavior of every component below that was given none.
 * Nesting is plain: the nearest provider wins.
 *
 * @param props - `reducedMotionBehavior`, and the subtree it applies to.
 * @returns The subtree, under that default.
 */
export const ReducedMotionProvider: FunctionComponent<PropsWithChildren<{ reducedMotionBehavior: ReducedMotionBehavior }>> = ({
  reducedMotionBehavior,
  children
}) => <ReducedMotionContext.Provider value={reducedMotionBehavior}>
  {children}
</ReducedMotionContext.Provider>

function readPreference (): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia(REDUCED_MOTION_QUERY).matches
}
