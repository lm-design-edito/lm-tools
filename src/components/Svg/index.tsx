import {
  type FunctionComponent,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import type { ClassNameProps } from '../../agnostic/@react/types/index.js'
import { clss } from '../../agnostic/css/clss/index.js'
import { mergeClassNames } from '../../agnostic/css/merge-class-names/index.js'
import {
  replaceIds,
  sanitizeSvg
} from '../../agnostic/sanitization/svg/index.js'
import type {
  ReplaceIdsOptions,
  SanitizeSvgOptions,
  SanitizeSvgOutput
} from '../../agnostic/sanitization/svg/types.js'
import {
  compIdAttribute,
  useCompId
} from '../utils/comp-id/index.js'
import type { CompIdProps } from '../utils/comp-id/types.js'
import { svg as publicClassName } from '../public-classnames.js'
import cssModule from './styles.module.css'

/**
 * Props for the {@link Svg} component.
 *
 * @property url - Where to fetch the drawing from. Read only when `source` is absent.
 * @property source - The drawing itself, as markup or as an element. An element is
 * serialized and sanitized like anything else, so it takes no shortcut through the filter.
 * @property sanitization - Options handed to `sanitizeSvg`, see {@link SanitizeSvgOptions}.
 * @property idReplacements - The name to give an `id` the drawing declares, by its original
 * name. An `id` left out is namespaced after this component's own id instead, which is what
 * keeps two copies of one drawing from colliding on `url(#a)` — so pinning a name is only
 * safe for a drawing appearing once on the page.
 * @property ariaLabel - The root's `aria-label`, naming what the drawing says for a reader
 * who cannot see it. Left out, the drawing is treated as decorative unless it labels itself.
 * @property onSanitized - Called with the sanitizer's full verdict, whatever came of it:
 * the removals and why a source was unusable, see {@link SanitizeSvgOutput}.
 * @property onIdsReplaced - Called with the name each of the drawing's `id`s was given,
 * which is how a consumer learns what to target.
 * @property onLoaded - Called once the drawing is in the document, with the root element.
 * @property onLoadFailed - Called when the drawing could not be fetched, or came back
 * unusable from the sanitizer.
 * @property className - Optional additional class name(s) applied to the root element.
 */
export type Props = {
  url?: string
  source?: string | Element
  sanitization?: SanitizeSvgOptions
  idReplacements?: Record<string, string>
  ariaLabel?: string
  onSanitized?: (output: SanitizeSvgOutput) => void
  onIdsReplaced?: (idReplacements: Record<string, string>) => void
  onLoaded?: (rootElement: SVGSVGElement) => void
  onLoadFailed?: (error: Error) => void
}
  & ClassNameProps
  & CompIdProps

/**
 * An untrusted SVG, rendered as live DOM nodes a stylesheet can reach.
 *
 * The drawing is fetched or read as markup, run through `sanitizeSvg`, and what comes
 * back — real nodes, never a string — is adopted into the component's own root. No
 * markup ever meets a live parser, and the component holds no wrapper: the root **is**
 * the `<svg>`, carrying the sanitized drawing's attributes, so the same element answers
 * to the class a theme paints and to the `viewBox` the file declared.
 *
 * `source` wins over `url`, and resolves without a request. A change of either aborts
 * whatever was in flight and starts over.
 *
 * Every `id` the drawing declares is then renamed after this component's own id, and what
 * points at one is rewritten to match, so two copies of a drawing never collide on
 * `url(#a)`. `onIdsReplaced` reports the names given.
 *
 * ### Accessibility
 * A drawing nothing was said about is decorative: the root takes `aria-hidden` and
 * `focusable='false'`. An `ariaLabel` makes it an image with that name, and a drawing that
 * labels itself — `aria-label`, `aria-labelledby`, `role='img'` or a `<title>` of its
 * own — is left as it is.
 *
 * ### Root element modifiers
 * - `--loading` — nothing is in the root yet, which is also the state of a component
 *   given neither `url` nor `source`.
 * - `--loaded` — the drawing is in the document.
 * - `--failed` — the fetch failed, or the sanitizer could not use the source.
 *
 * @param props - Component properties.
 * @see {@link Props}
 * @returns An `<svg>` root holding the sanitized drawing.
 */
export const Svg: FunctionComponent<Props> = ({
  compId: givenCompId,
  url,
  source,
  sanitization,
  idReplacements,
  ariaLabel,
  onSanitized,
  onIdsReplaced,
  onLoaded,
  onLoadFailed,
  className
}) => {
  const compId = useCompId(givenCompId)
  const rootRef = useRef<SVGSVGElement>(null)
  const adoptedAttributeNamesRef = useRef<string[]>([])

  // Read from the effects below, so a handler passed as an inline arrow does not
  // re-trigger a fetch on every render.
  const handlersRef = useRef({ onSanitized, onIdsReplaced, onLoaded, onLoadFailed })
  handlersRef.current = { onSanitized, onIdsReplaced, onLoaded, onLoadFailed }

  // State
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [sourceMarkup, setSourceMarkup] = useState<string | null>(null)
  const [drawing, setDrawing] = useState<Drawing | null>(null)
  const sanitizationKey = JSON.stringify(sanitization ?? {})
  const idReplacementsKey = JSON.stringify(idReplacements ?? {})
  // The keys stand in for the options themselves, whose identity a caller writing an
  // object literal cannot be asked to keep stable.
  const sanitizationOptions = useMemo<SanitizeSvgOptions>(
    () => ({ ...sanitization }),
    [sanitizationKey]
  )
  const replaceIdsOptions = useMemo<ReplaceIdsOptions>(
    () => ({
      replacements: idReplacements,
      generatedIdPrefix: `${publicClassName}-${compId}-`
    }),
    [compId, idReplacementsKey]
  )

  useEffect(() => {
    if (source !== undefined) {
      setSourceMarkup(typeof source === 'string'
        ? source
        : new XMLSerializer().serializeToString(source))
      return undefined
    }
    if (url === undefined) {
      setSourceMarkup(null)
      return undefined
    }
    const controller = new AbortController()
    setLoadState('loading')
    window.fetch(url, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error(`${url} answered ${response.status}`)
        return await response.text()
      })
      .then(markup => { setSourceMarkup(markup) })
      .catch((thrown: unknown) => {
        if (controller.signal.aborted) return
        setLoadState('failed')
        handlersRef.current.onLoadFailed?.(readError(thrown))
      })
    return () => { controller.abort() }
  }, [url, source])

  useEffect(() => {
    if (sourceMarkup === null) return
    const output = sanitizeSvg(sourceMarkup, sanitizationOptions)
    handlersRef.current.onSanitized?.(output)
    const { svgElement } = output
    if (svgElement === null) {
      setDrawing(null)
      setLoadState('failed')
      handlersRef.current.onLoadFailed?.(new Error(output.errorMessage ?? 'source yielded no drawing'))
      return
    }
    handlersRef.current.onIdsReplaced?.(replaceIds(svgElement, replaceIdsOptions))
    setDrawing({
      svgElement,
      className: svgElement.getAttribute('class'),
      isSelfLabelled: readIsSelfLabelled(svgElement)
    })
    setLoadState('loaded')
  }, [sourceMarkup, sanitizationOptions, replaceIdsOptions])

  useEffect(() => {
    const rootElement = rootRef.current
    if (rootElement === null) return
    adoptedAttributeNamesRef.current.forEach(name => rootElement.removeAttribute(name))
    if (drawing === null) {
      adoptedAttributeNamesRef.current = []
      rootElement.replaceChildren()
      return
    }
    const adoptedAttributeNames: string[] = []
    Array.from(drawing.svgElement.attributes).forEach(({ name, value }) => {
      // The class is merged into the rendered one instead, so React stays the only
      // writer of the attribute it owns.
      if (name === 'class') return
      rootElement.setAttribute(name, value)
      adoptedAttributeNames.push(name)
    })
    adoptedAttributeNamesRef.current = adoptedAttributeNames
    rootElement.replaceChildren(...Array.from(drawing.svgElement.childNodes))
    handlersRef.current.onLoaded?.(rootElement)
  }, [drawing])

  // Rendering
  const c = clss(publicClassName, { cssModule })
  const rootClss = mergeClassNames(c(null, {
    loading: loadState === 'loading',
    loaded: loadState === 'loaded',
    failed: loadState === 'failed'
  }), drawing?.className, className)
  return <svg
    {...compIdAttribute(compId)}
    {...readAccessibilityAttributes(ariaLabel, drawing)}
    ref={rootRef}
    className={rootClss} />
}

type LoadState = 'loading' | 'loaded' | 'failed'

type Drawing = {
  svgElement: SVGElement
  className: string | null
  isSelfLabelled: boolean
}

type AccessibilityAttributes = {
  role?: string
  'aria-label'?: string
  'aria-hidden'?: boolean
  focusable?: boolean
}

function readAccessibilityAttributes (
  ariaLabel: string | undefined,
  drawing: Drawing | null
): AccessibilityAttributes {
  if (ariaLabel !== undefined) return { role: 'img', 'aria-label': ariaLabel }
  if (drawing?.isSelfLabelled === true) return {}
  return { 'aria-hidden': true, focusable: false }
}

function readIsSelfLabelled (svgElement: SVGElement): boolean {
  if (svgElement.getAttribute('aria-label') !== null) return true
  if (svgElement.getAttribute('aria-labelledby') !== null) return true
  if (svgElement.getAttribute('role') === 'img') return true
  return Array.from(svgElement.children).some(child => child.localName === 'title')
}

function readError (thrown: unknown): Error {
  return thrown instanceof Error ? thrown : new Error(String(thrown))
}
