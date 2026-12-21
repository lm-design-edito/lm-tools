/**
 * How a component that moves on its own answers the reader's reduced-motion preference.
 *
 * - `respect` — follows the preference: when it is set, nothing starts on its own, while
 *   an explicit request — a command, a controlling prop — still does.
 * - `always` — behaves as if the preference were set, whatever the reader's system says.
 * - `ignore` — never reads the preference.
 */
export const REDUCED_MOTION_BEHAVIORS = [
  'respect',
  'always',
  'ignore'
] as const

/** One of {@link REDUCED_MOTION_BEHAVIORS}. */
export type ReducedMotionBehavior = typeof REDUCED_MOTION_BEHAVIORS[number]

/** The prop every component that moves on its own takes. */
export type ReducedMotionProps = {
  /** How the reader's reduced-motion preference is answered. Defaults to `'respect'`. */
  reducedMotionBehavior?: ReducedMotionBehavior
}
