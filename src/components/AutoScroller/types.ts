/**
 * Every verb an auto scroller answers. Both are inert while `play` arrived as a prop: a
 * verb never contradicts the parent.
 */
export const AUTO_SCROLLER_ACTION_VERBS = [
  'play',
  'pause'
] as const

/** One of {@link AUTO_SCROLLER_ACTION_VERBS}. */
export type AutoScrollerActionVerb = typeof AUTO_SCROLLER_ACTION_VERBS[number]
