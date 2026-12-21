import {
  type FunctionComponent,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react'
import { useStateChangeDispatch } from '../../agnostic/@react/effects/use-state-change-dispatch/index.js'
import type {
  ChildrenProps,
  ClassNameProps
} from '../../agnostic/@react/types/index.js'
import { clss } from '../../agnostic/css/clss/index.js'
import { mergeClassNames } from '../../agnostic/css/merge-class-names/index.js'
import {
  compIdAttribute,
  useCompId
} from '../utils/comp-id/index.js'
import type { CompIdProps } from '../utils/comp-id/types.js'
import { useCommands } from '../utils/commands/index.js'
import { useDisclosure } from '../utils/disclosure/index.js'
import { useReducedMotion } from '../utils/reduced-motion/index.js'
import type { ReducedMotionProps } from '../utils/reduced-motion/types.js'
import { useVisibilityTriggers } from '../utils/visibility/index.js'
import type { VisibilityProps } from '../utils/visibility/types.js'
import { autoScroller as publicClassName } from '../public-classnames.js'
import cssModule from './styles.module.css'

export { publicClassName }

// Under a pixel from the end counts as the end: a fractional scroll size can leave the
// position just short of the maximum it will ever reach.
const END_TOLERANCE_PX = 1

/**
 * Props for the AutoScroller component.
 *
 * @property targetSelector - Selects the elements to scroll among the root's
 * descendants, every match. Left out, the root scrolls itself.
 * @property orientation - The axis scrolled along. Defaults to `'horizontal'`.
 * @property pixelsPerSecond - The speed, negative to scroll backwards. Defaults to `0`.
 * @property play - Controlled play state.
 * @property defaultPlay - Whether it plays from mount, in uncontrolled mode. Withheld
 * under reduced motion.
 * @property loop - Jumps back to the start on reaching the end, rather than stopping there.
 * @property onEnded - Every scrolled element reached its end, without `loop`.
 * @property onLooped - A scrolled element jumped back to its start, once per jump.
 * @property onIsPlayingChanged - The effective play state changed, its drop at the end
 * included.
 * @property onIsEndedChanged - Every scrolled element reached its end, or one left it.
 * @property className - Added to the root element.
 * @property children - Rendered inside the root.
 *
 * No handler fires on mount. Plus {@link ReducedMotionProps} and the triggers of
 * {@link VisibilityProps}.
 */
export type Props = {
  targetSelector?: string
  orientation?: 'horizontal' | 'vertical'
  pixelsPerSecond?: number
  play?: boolean
  defaultPlay?: boolean
  loop?: boolean
  onEnded?: () => void
  onLooped?: () => void
  onIsPlayingChanged?: (isPlaying: boolean) => void
  onIsEndedChanged?: (isEnded: boolean) => void
}
  & ChildrenProps
  & ClassNameProps
  & CompIdProps
  & ReducedMotionProps
  & VisibilityProps

/**
 * Scrolls elements at a constant speed while it plays: its own root, or every
 * descendant `targetSelector` matches, all at the same speed.
 *
 * The position is held as a float and only its whole-pixel part is applied, through
 * `scrollBy` — so a slow speed never stalls on a browser that rounds the scroll
 * position, and a scrolled element that moves its own position, as `InfiniteStrip`
 * does at every wrap, keeps looping under it.
 *
 * The reader is not meant to scroll by hand: the root's stylesheet takes the scroll
 * away when the root is the scrolled element — `--scrolling-itself` —, and a scrolled
 * descendant is expected to do the same — `noUserScroll` on an `InfiniteStrip`.
 *
 * Each scrolled element runs on its own: without `loop` it stops at its end, and the
 * component is ended once all of them are; with `loop` each jumps back to its start
 * when it gets there.
 *
 * ### CSS elements
 * Root modifiers: `scrolling-itself`, `playing`, `ended`, `reduced-motion`, `visible`.
 *
 * ### Commands
 * - `play`, `pause` — inert while `play` arrived as a prop. Under reduced motion only a
 *   `play` with the `user` origin starts it; `pause` is taken from anyone.
 *
 * @param props - Component properties.
 * @see {@link Props}
 * @returns A div wrapping `children`.
 *
 * @remarks
 * Under reduced motion — see {@link ReducedMotionProps} — nothing starts it on its own:
 * `defaultPlay` and an `automatic` `play` command are withheld, a `user` one starts it
 * until the next `pause`, and the `play` prop does too unless the behavior is strict.
 * Motion that started on its own stops when the preference turns on. It does not play
 * behind an undisclosed `Disclaimer`.
 */
export const AutoScroller: FunctionComponent<Props> = ({
  compId: givenCompId,
  whenVisible,
  whenHidden,
  onVisibilityChanged,
  visibilityThreshold,
  visibilityRoot,
  visibilityRootMargin,
  visibilityOnAfterMs,
  visibilityOffAfterMs,
  reducedMotionBehavior,
  targetSelector,
  orientation = 'horizontal',
  pixelsPerSecond = 0,
  play,
  defaultPlay,
  loop,
  onEnded,
  onLooped,
  onIsPlayingChanged,
  onIsEndedChanged,
  className,
  children
}) => {
  const compId = useCompId(givenCompId)

  // State
  const rootRef = useRef<HTMLDivElement>(null)
  const [internalPlay, setInternalPlay] = useState(defaultPlay ?? false)
  const [isStartedByUser, setIsStartedByUser] = useState(false)
  const [isEnded, setIsEnded] = useState(false)
  const { isDisclosed } = useDisclosure()
  const { isReducedMotion, isControlledMotionAllowed } = useReducedMotion(reducedMotionBehavior)
  const onLoopedRef = useRef(onLooped)
  onLoopedRef.current = onLooped
  const isHorizontal = orientation === 'horizontal'
  const isScrollingItself = targetSelector === undefined
  const isMotionAllowed = !isReducedMotion
    || (play === undefined ? isStartedByUser : isControlledMotionAllowed)
  const isPlaying = (play ?? internalPlay)
    && !isEnded
    && isDisclosed
    && isMotionAllowed

  const isVisible = useVisibilityTriggers(compId, rootRef, {
    whenVisible,
    whenHidden,
    onVisibilityChanged,
    visibilityThreshold,
    visibilityRoot,
    visibilityRootMargin,
    visibilityOnAfterMs,
    visibilityOffAfterMs
  })

  const findScrolledElements = useCallback((): HTMLElement[] => {
    const rootElement = rootRef.current
    if (rootElement === null) return []
    if (targetSelector === undefined) return [rootElement]
    return Array.from(rootElement.querySelectorAll<HTMLElement>(targetSelector))
  }, [targetSelector])

  const readIsAtEnd = useCallback((scrolledElement: HTMLElement): boolean => {
    const scrollPosition = isHorizontal ? scrolledElement.scrollLeft : scrolledElement.scrollTop
    const maximumScrollPosition = isHorizontal
      ? scrolledElement.scrollWidth - scrolledElement.clientWidth
      : scrolledElement.scrollHeight - scrolledElement.clientHeight
    if (maximumScrollPosition <= 0) return false
    if (pixelsPerSecond > 0) return scrollPosition >= maximumScrollPosition - END_TOLERANCE_PX
    if (pixelsPerSecond < 0) return scrollPosition <= END_TOLERANCE_PX
    return false
  }, [isHorizontal, pixelsPerSecond])

  // Commands
  useCommands(compId, {
    play: ({ origin }) => {
      if (play !== undefined) return
      if (origin === 'user') setIsStartedByUser(true)
      setInternalPlay(true)
    },
    pause: () => {
      if (play !== undefined) return
      setIsStartedByUser(false)
      setInternalPlay(false)
    }
  })

  // State dispatch
  useStateChangeDispatch(isPlaying, onIsPlayingChanged)
  useStateChangeDispatch(isEnded, ended => {
    onIsEndedChanged?.(ended)
    if (ended) onEnded?.()
  })

  // Fx. dep. readIsAtEnd - A new speed or axis may point away from the end it stopped at.
  useEffect(() => {
    const scrolledElements = findScrolledElements()
    if (scrolledElements.length === 0) return
    setIsEnded(loop !== true && scrolledElements.every(readIsAtEnd))
  }, [readIsAtEnd, loop, findScrolledElements])

  // Fx. dep. isPlaying & the motion settings - The clock, one step per frame while playing.
  useEffect(() => {
    if (!isPlaying || pixelsPerSecond === 0) return
    let animationFrame: number | null = null
    let previousTimestamp: number | null = null
    const pendingDistances = new WeakMap<HTMLElement, number>()
    const stepElement = (scrolledElement: HTMLElement, elapsedSeconds: number): void => {
      if (loop !== true && readIsAtEnd(scrolledElement)) return
      const pendingDistance = (pendingDistances.get(scrolledElement) ?? 0) + elapsedSeconds * pixelsPerSecond
      const wholeDistance = Math.trunc(pendingDistance)
      pendingDistances.set(scrolledElement, pendingDistance - wholeDistance)
      if (wholeDistance !== 0) scrolledElement.scrollBy(isHorizontal ? { left: wholeDistance } : { top: wholeDistance })
      if (loop !== true || !readIsAtEnd(scrolledElement)) return
      const startPosition = pixelsPerSecond > 0
        ? 0
        : (isHorizontal
            ? scrolledElement.scrollWidth - scrolledElement.clientWidth
            : scrolledElement.scrollHeight - scrolledElement.clientHeight)
      scrolledElement.scrollTo(isHorizontal ? { left: startPosition } : { top: startPosition })
      onLoopedRef.current?.()
    }
    const handleFrame = (timestamp: number): void => {
      animationFrame = requestAnimationFrame(handleFrame)
      const elapsedSeconds = previousTimestamp === null ? 0 : (timestamp - previousTimestamp) / 1000
      previousTimestamp = timestamp
      const scrolledElements = findScrolledElements()
      if (scrolledElements.length === 0) return
      scrolledElements.forEach(scrolledElement => stepElement(scrolledElement, elapsedSeconds))
      if (loop !== true && scrolledElements.every(readIsAtEnd)) setIsEnded(true)
    }
    animationFrame = requestAnimationFrame(handleFrame)
    return (): void => {
      if (animationFrame !== null) cancelAnimationFrame(animationFrame)
    }
  }, [isPlaying, pixelsPerSecond, isHorizontal, loop, findScrolledElements, readIsAtEnd])

  // Rendering
  const c = clss(publicClassName, { cssModule })
  const rootClss = mergeClassNames(
    c(null, {
      'scrolling-itself': isScrollingItself,
      'playing': isPlaying,
      'ended': isEnded,
      'reduced-motion': isReducedMotion,
      'visible': isVisible === true
    }),
    className
  )
  return <div
    {...compIdAttribute(compId)}
    ref={rootRef}
    className={rootClss}>
    {children}
  </div>
}
