/**
 * How a component that moves on its own answers the user's reduced-motion preference.
 * Under reduced motion nothing starts on its own: a command a user's gesture sent still
 * starts motion, an `automatic` one never does, and the levels differ on the
 * controlling prop.
 *
 * - `respect` — reduced motion when the preference is set; a controlling prop still
 *   starts motion.
 * - `strict` — reduced motion when the preference is set; a controlling prop is refused
 *   too, so only a user's gesture starts motion.
 * - `always` — reduced motion whatever the preference, with the rules of `respect`.
 * - `always-strict` — reduced motion whatever the preference, with the rules of `strict`.
 * - `ignore` — the preference is never read.
 */
export const REDUCED_MOTION_BEHAVIORS = [
  'respect',
  'strict',
  'always',
  'always-strict',
  'ignore'
] as const

/** One of {@link REDUCED_MOTION_BEHAVIORS}. */
export type ReducedMotionBehavior = typeof REDUCED_MOTION_BEHAVIORS[number]

/** The prop every component that moves on its own takes. */
export type ReducedMotionProps = {
  /**
   * How the user's reduced-motion preference is answered. Defaults to the nearest
   * `ReducedMotionProvider`'s, else `'respect'`.
   */
  reducedMotionBehavior?: ReducedMotionBehavior
}

/** What a component that moves on its own needs to know, once its behavior is resolved. */
export type ReducedMotionState = {
  /** Reduced motion applies: nothing starts on its own. */
  isReducedMotion: boolean
  /** A controlling prop may start motion — `false` only under reduced motion and a strict level. */
  isControlledMotionAllowed: boolean
}
