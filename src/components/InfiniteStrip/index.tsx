import {
  type FunctionComponent,
  Children,
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react'
import type {
  ChildrenProps,
  ClassNameProps
} from '../../agnostic/@react/types/index.js'
import { clss } from '../../agnostic/css/clss/index.js'
import { mergeClassNames } from '../../agnostic/css/merge-class-names/index.js'
import { absoluteModulo } from '../../agnostic/numbers/absolute-modulo/index.js'
import { clamp } from '../../agnostic/numbers/clamp/index.js'
import {
  compIdAttribute,
  useCompId
} from '../utils/comp-id/index.js'
import type { CompIdProps } from '../utils/comp-id/types.js'
import { useVisibilityTriggers } from '../utils/visibility/index.js'
import type { VisibilityProps } from '../utils/visibility/types.js'
import { infiniteStrip as publicClassName } from '../public-classnames.js'
import cssModule from './styles.module.css'

export { publicClassName }

// A safety net under the unbounded check: no layout should ever need this many.
const MAXIMUM_COPIES_COUNT = 50

/**
 * Props for the InfiniteStrip component.
 *
 * @property orientation - The axis the strip runs and scrolls along. Defaults to
 * `'horizontal'`.
 * @property noUserScroll - Takes the scroll away from the reader. The strip can still be
 * scrolled programmatically, which is how an outside driver moves it.
 * @property className - Added to the root element.
 * @property children - One item per child, repeated as many times as the strip needs.
 */
export type Props = {
  orientation?: 'horizontal' | 'vertical'
  noUserScroll?: boolean
}
  & ChildrenProps
  & ClassNameProps
  & CompIdProps
  & VisibilityProps

/**
 * A scrollable strip that never reaches an end: its children are rendered once, then
 * repeated in copies until the strip is filled, and the scroll position is brought back
 * by one period whenever it leaves the range `[period, 2 × period)`, so there is always
 * a full period of content on either side.
 *
 * The scroll is native, so touch and trackpad momentum come for free, and a driver that
 * scrolls the root — by `scrollBy`, in deltas rather than absolute positions, since the
 * strip moves its own position at every wrap — sees it loop.
 *
 * ### CSS elements
 * - `set`, `set--copy` — one per repetition, `display: contents`, so the gap the
 *   consumer sets on the root applies evenly between every item. Copies are
 *   `aria-hidden` and `inert`.
 * - `item` — one per child.
 *
 * Root modifiers: `horizontal`, `vertical`, `no-user-scroll`, `measured`, `unbounded`,
 * `visible`.
 *
 * ### Data attributes
 * `data-period` — the period, as a plain number of pixels.
 *
 * ### CSS custom properties
 * `--lm-infinite-strip-period`, the period as a `px` length, and
 * `--lm-infinite-strip-period-raw`, the plain number.
 *
 * All three stay absent until the first measurement lands.
 *
 * @param props - Component properties.
 * @see {@link Props}
 * @returns A scrollable element holding the children and their copies.
 *
 * @remarks
 * The period is the distance from the first item to its first copy, gap included, read
 * whenever the root or an item changes size — so a late image or font lands right.
 *
 * **The strip needs a bounded length on its axis** — a width it does not take from its
 * content, a height in `vertical`. A root that grows with what it holds would ask for
 * more copies at every measure: it is detected instead, kept to a single copy, flagged
 * `--unbounded` and warned about once in the console. Copies never exceed fifty.
 */
export const InfiniteStrip: FunctionComponent<Props> = ({
  compId: givenCompId,
  whenVisible,
  whenHidden,
  onVisibilityChanged,
  visibilityThreshold,
  visibilityRoot,
  visibilityRootMargin,
  visibilityOnAfterMs,
  visibilityOffAfterMs,
  orientation = 'horizontal',
  noUserScroll,
  className,
  children
}) => {
  const compId = useCompId(givenCompId)

  // State
  const rootRef = useRef<HTMLDivElement>(null)
  const originalSetRef = useRef<HTMLDivElement>(null)
  const firstCopyRef = useRef<HTMLDivElement>(null)
  const periodRef = useRef<number | null>(null)
  const hasWarnedUnboundedRef = useRef(false)
  const [period, setPeriod] = useState<number | null>(null)
  const [isUnbounded, setIsUnbounded] = useState(false)
  const [copiesCount, setCopiesCount] = useState(1)
  const childrenCount = Children.count(children)
  const isHorizontal = orientation === 'horizontal'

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

  const wrapScrollPosition = useCallback((): void => {
    const rootElement = rootRef.current
    const currentPeriod = periodRef.current
    if (rootElement === null || currentPeriod === null) return
    const scrollPosition = isHorizontal ? rootElement.scrollLeft : rootElement.scrollTop
    if (scrollPosition >= currentPeriod && scrollPosition < 2 * currentPeriod) return
    const wrappedPosition = currentPeriod + absoluteModulo(scrollPosition - currentPeriod, currentPeriod)
    if (isHorizontal) rootElement.scrollLeft = wrappedPosition
    else rootElement.scrollTop = wrappedPosition
  }, [isHorizontal])

  const measure = useCallback((): void => {
    const rootElement = rootRef.current
    const firstItem = originalSetRef.current?.firstElementChild ?? null
    const firstCopiedItem = firstCopyRef.current?.firstElementChild ?? null
    if (rootElement === null || firstItem === null || firstCopiedItem === null) return
    const itemRect = firstItem.getBoundingClientRect()
    const copiedItemRect = firstCopiedItem.getBoundingClientRect()
    const measuredPeriod = isHorizontal
      ? copiedItemRect.left - itemRect.left
      : copiedItemRect.top - itemRect.top
    if (measuredPeriod <= 0) return
    periodRef.current = measuredPeriod
    setPeriod(measuredPeriod)
    const viewportLength = isHorizontal ? rootElement.clientWidth : rootElement.clientHeight
    const lastItem = rootElement.lastElementChild?.lastElementChild ?? firstItem
    const lastItemRect = lastItem.getBoundingClientRect()
    const rootStyle = window.getComputedStyle(rootElement)
    const contentLength = isHorizontal
      ? lastItemRect.right - itemRect.left + parseFloat(rootStyle.paddingLeft) + parseFloat(rootStyle.paddingRight)
      : lastItemRect.bottom - itemRect.top + parseFloat(rootStyle.paddingTop) + parseFloat(rootStyle.paddingBottom)
    // A root exactly as long as its content takes its length from it, so more copies
    // would only lengthen it: the measure would never settle.
    const isRootFollowingContent = Math.abs(viewportLength - contentLength) <= 1
    setIsUnbounded(isRootFollowingContent)
    if (isRootFollowingContent) {
      if (!hasWarnedUnboundedRef.current) {
        hasWarnedUnboundedRef.current = true
        // eslint-disable-next-line no-console
        console.warn(`InfiniteStrip needs a bounded ${isHorizontal ? 'width' : 'height'}: its root grows with its content, so it is kept to a single copy`)
      }
      setCopiesCount(1)
      return
    }
    const wantedCopiesCount = Math.ceil(viewportLength / measuredPeriod) + 2
    if (wantedCopiesCount > MAXIMUM_COPIES_COUNT) {
      // eslint-disable-next-line no-console
      console.warn(`InfiniteStrip asked for ${wantedCopiesCount} copies, capped at ${MAXIMUM_COPIES_COUNT}`)
    }
    setCopiesCount(clamp(wantedCopiesCount, 1, MAXIMUM_COPIES_COUNT))
  }, [isHorizontal])

  // Fx. dep. childrenCount, measure - Measure again whenever a box changes size.
  useEffect(() => {
    const rootElement = rootRef.current
    const originalSet = originalSetRef.current
    if (rootElement === null || originalSet === null) return
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(rootElement)
    Array.from(originalSet.children).forEach(item => observer.observe(item))
    return (): void => observer.disconnect()
  }, [childrenCount, measure])

  // Fx. dep. period, copiesCount - Land in range once the copies the measure asked for exist.
  useEffect(() => {
    wrapScrollPosition()
  }, [period, copiesCount, wrapScrollPosition])

  // Fx. dep. wrapScrollPosition - Wrapped on every event rather than once a frame: a
  // fast fling could otherwise reach the end of the copies between two frames.
  useEffect(() => {
    const rootElement = rootRef.current
    if (rootElement === null) return
    rootElement.addEventListener('scroll', wrapScrollPosition, { passive: true })
    return (): void => rootElement.removeEventListener('scroll', wrapScrollPosition)
  }, [wrapScrollPosition])

  // Rendering
  const c = clss(publicClassName, { cssModule })
  const rootClss = mergeClassNames(
    c(null, {
      'horizontal': isHorizontal,
      'vertical': !isHorizontal,
      'no-user-scroll': noUserScroll === true,
      'measured': period !== null,
      'unbounded': isUnbounded,
      'visible': isVisible === true
    }),
    className
  )
  const originalSetClss = c('set')
  const copySetClss = c('set', { copy: true })
  const itemClss = c('item')
  const dataAttributes: Record<string, string> = period === null
    ? {}
    : { 'data-period': `${period}` }
  const cssCustomProps: Record<string, string> = period === null
    ? {}
    : {
        '--lm-infinite-strip-period': `${period}px`,
        '--lm-infinite-strip-period-raw': `${period}`
      }
  const items = Children.map(children, (child, pos) => <div
    key={pos}
    className={itemClss}>
    {child}
  </div>)
  return <div
    {...compIdAttribute(compId)}
    {...dataAttributes}
    ref={rootRef}
    className={rootClss}
    style={{ ...cssCustomProps }}>
    <div
      ref={originalSetRef}
      className={originalSetClss}>
      {items}
    </div>
    {Array.from({ length: copiesCount }, (_, copyPos) => <div
      key={copyPos}
      ref={copyPos === 0 ? firstCopyRef : undefined}
      className={copySetClss}
      aria-hidden='true'
      inert>
      {items}
    </div>)}
  </div>
}
