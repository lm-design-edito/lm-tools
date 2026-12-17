import {
  useRef,
  useEffect,
  type JSX,
  type FunctionComponent
} from 'react'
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
import { useVisibilityTriggers } from '../utils/visibility/index.js'
import type { VisibilityProps } from '../utils/visibility/types.js'
import { eventListener as publicClassName } from '../public-classnames.js'
import cssModule from './styles.module.css'

export { publicClassName }

/**
 * Props for the EventListenerComponent.
 *
 * @property className - Optional additional class name(s) applied to the root element.
 * @property type - Event type or list of event types to listen to (e.g. "click", ["mouseenter", "focus"]).
 * @property targetSelector - Optional CSS selector used to match descendant elements
 * within the root element. If omitted, the listener is attached to the root element itself.
 * @property onEvent - Callback invoked when one of the specified events is triggered.
 * Receives the native DOM Event object.
 * @property children - React children rendered inside the root element.
 *
 * Plus the visibility triggers of {@link VisibilityProps} — `whenVisible`, `whenHidden`,
 * `onVisibilityChanged` and the five `visibility*` settings.
 */
export type Props = {
  type?: string | string[]
  targetSelector?: string
  onEvent?: (e: Event) => void
}
  & ChildrenProps
  & ClassNameProps
  & CompIdProps
  & VisibilityProps

/**
 * Component that attaches one or multiple DOM event listeners to its root element
 * or to matching descendants.
 *
 * ### Root element modifiers
 * - `--visible` — the component has settled into view. Absent until something asks
 * about visibility, since nothing is observed before that.
 *
 * @param props - Component properties
 * @see {@link Props}
 * @returns A div element wrapping `children`, with configured event listeners.
 */
export const EventListenerComponent: FunctionComponent<Props> = ({
  compId: givenCompId,
  whenVisible,
  whenHidden,
  onVisibilityChanged,
  visibilityThreshold,
  visibilityRoot,
  visibilityRootMargin,
  visibilityOnAfterMs,
  visibilityOffAfterMs,
  className,
  type,
  targetSelector,
  onEvent,
  children
}): JSX.Element => {
  const compId = useCompId(givenCompId)

  // Effects & refs
  const rootRef = useRef<HTMLDivElement>(null)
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
  useEffect(() => {
    const root = rootRef.current
    if (onEvent === undefined || type === undefined || root === null) return
    const typeArr = Array.isArray(type) ? type : [type]
    const elements = Array.from(targetSelector === undefined ? [root] : root.querySelectorAll(targetSelector))
    elements.forEach(e => typeArr.forEach(t => e.addEventListener(t, onEvent)))
    return () => elements.forEach(e => typeArr.forEach(t => e.removeEventListener(t, onEvent)))
  }, [targetSelector, type, onEvent])

  // Rendering
  const c = clss(publicClassName, { cssModule })
  const rootClss = mergeClassNames(c(null, { visible: isVisible === true }), className)
  return <div
    {...compIdAttribute(compId)}
    className={rootClss}
    ref={rootRef}>
    {children}
  </div>
}
