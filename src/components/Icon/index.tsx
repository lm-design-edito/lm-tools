/* eslint-disable no-console */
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
import { isRecord } from '../../agnostic/objects/is-record/index.js'
import type {
  SanitizeSvgOptions,
  SanitizeSvgOutput
} from '../../agnostic/sanitization/svg/types.js'
import { Svg } from '../Svg/index.js'
import type { CompIdProps } from '../utils/comp-id/types.js'
import { icon as publicClassName } from '../public-classnames.js'
import cssModule from './styles.module.css'
import type {
  IconRegistry,
  IconRegistryEntry,
  IconResolution
} from './types.js'

/**
 * Props for the {@link Icon} component.
 *
 * @property name - The drawing's name in the registry.
 * @property registryUrl - Where the registry's manifest lives. Every path it holds is
 * resolved against this URL, and one request is made per registry, shared by every icon
 * reading it.
 * @property size - The size the drawing will be rendered at, in pixels, which **selects
 * a file and never sets a dimension** — CSS remains free to render it smaller. A file is
 * only ever scaled up, so the one chosen is the largest at or below this value, and the
 * canonical one when nothing sits that low. Left out, the canonical file is used.
 * `'auto'` takes the value from the rendered root instead, and follows it.
 * @property sanitization - Options handed to `sanitizeSvg`, see {@link SanitizeSvgOptions}.
 * @property ariaLabel - The root's `aria-label`. Left out, the drawing is decorative,
 * which is what an icon beside text that already names the thing should be.
 * @property onResolved - Called with the file the registry settled on, see
 * {@link IconResolution}.
 * @property onSanitized - Called with the sanitizer's full verdict, see {@link SanitizeSvgOutput}.
 * @property onLoaded - Called once the drawing is in the document, with the root element.
 * @property onLoadFailed - Called when the registry could not be read, when it holds no
 * such name, and when the drawing itself could not be loaded or sanitized.
 * @property className - Optional additional class name(s) applied to the root element.
 */
export type Props = {
  name: string
  registryUrl: string
  size?: number | 'auto'
  sanitization?: SanitizeSvgOptions
  ariaLabel?: string
  onResolved?: (resolution: IconResolution) => void
  onSanitized?: (output: SanitizeSvgOutput) => void
  onLoaded?: (rootElement: SVGSVGElement) => void
  onLoadFailed?: (error: Error) => void
}
  & ClassNameProps
  & CompIdProps

/**
 * A named drawing from a registry, rendered through {@link Svg}.
 *
 * The registry is a `manifest.json` mapping a name to the files that drawing is published
 * as: a canonical one designed for no size in particular, and any number of files each
 * designed for one. Which one is used follows a single rule — **a drawing is scaled up,
 * never down** — so `Icon` takes the largest file at or below the size asked for, and the
 * canonical one when nothing sits that low. A registry holding neither leaves no way
 * around scaling down, and `onResolved` reports it with `chosenSize` above `requestedSize`.
 *
 * The component renders no element of its own: `Svg` owns the root, which is the `<svg>`
 * itself, so the class a theme paints and the drawing it paints are the same element.
 *
 * ### Root element modifiers
 * - `--resolving` — the registry has not answered yet.
 * - `--resolved` — a file has been chosen.
 * - `--unknown` — the registry holds no drawing under that name.
 * - `--failed` — the registry could not be read.
 *
 * Beside these sit `Svg`'s own `--loading`, `--loaded` and `--failed`, each about its own
 * floor: an unknown name leaves the drawing in `--loading`, since nothing was asked of it.
 *
 * @param props - Component properties.
 * @see {@link Props}
 * @returns An `<svg>` root holding the sanitized drawing.
 */
export const Icon: FunctionComponent<Props> = ({
  compId,
  name,
  registryUrl,
  size,
  sanitization,
  ariaLabel,
  onResolved,
  onSanitized,
  onLoaded,
  onLoadFailed,
  className
}) => {
  // Read from the effects below, so a handler passed as an inline arrow does not
  // re-trigger a registry read on every render.
  const handlersRef = useRef({ onResolved, onLoaded, onLoadFailed })
  handlersRef.current = { onResolved, onLoaded, onLoadFailed }
  const observerRef = useRef<ResizeObserver | null>(null)

  // State
  const [registryState, setRegistryState] = useState<RegistryState>('resolving')
  const [entry, setEntry] = useState<IconRegistryEntry | null>(null)
  const [observedSize, setObservedSize] = useState<number | null>(null)

  useEffect(() => {
    let disposed = false
    setRegistryState('resolving')
    readRegistry(registryUrl)
      .then(registry => {
        if (disposed) return
        const foundEntry = registry.icons[name]
        if (foundEntry === undefined) {
          setEntry(null)
          setRegistryState('unknown')
          handlersRef.current.onLoadFailed?.(new Error(`${registryUrl} holds no icon named ${name}`))
          return
        }
        setEntry(foundEntry)
        setRegistryState('resolved')
      })
      .catch((thrown: unknown) => {
        if (disposed) return
        setEntry(null)
        setRegistryState('failed')
        handlersRef.current.onLoadFailed?.(thrown instanceof Error ? thrown : new Error(String(thrown)))
      })
    return () => { disposed = true }
  }, [registryUrl, name])

  const requestedSize = size === 'auto' ? observedSize : size ?? null
  const resolution = useMemo(
    () => entry === null ? null : readIconResolution(entry, requestedSize, registryUrl),
    [entry, requestedSize, registryUrl]
  )

  useEffect(() => {
    if (resolution === null) return
    handlersRef.current.onResolved?.(resolution)
  }, [resolution])

  useEffect(() => {
    return () => { observerRef.current?.disconnect() }
  }, [])

  const handleRootResized = (entries: ResizeObserverEntry[]): void => {
    const firstEntry = entries[0]
    if (firstEntry === undefined) return
    const observedWidth = Math.round(firstEntry.contentRect.width)
    setObservedSize(observedWidth > 0 ? observedWidth : null)
  }

  // The root is Svg's, so this is the first moment there is an element to measure: an
  // auto-sized icon loads its canonical file, then follows what the layout gave it.
  const handleLoaded = (rootElement: SVGSVGElement): void => {
    handlersRef.current.onLoaded?.(rootElement)
    if (size !== 'auto' || observerRef.current !== null) return
    const observer = new ResizeObserver(handleRootResized)
    observer.observe(rootElement)
    observerRef.current = observer
  }

  // Rendering
  const c = clss(publicClassName, { cssModule })
  const rootClss = mergeClassNames(c(null, {
    resolving: registryState === 'resolving',
    resolved: registryState === 'resolved',
    unknown: registryState === 'unknown',
    failed: registryState === 'failed'
  }), className)
  return <Svg
    url={resolution?.url}
    sanitization={sanitization}
    ariaLabel={ariaLabel}
    compId={compId}
    className={rootClss}
    onSanitized={onSanitized}
    onLoaded={handleLoaded}
    onLoadFailed={onLoadFailed} />
}

type RegistryState = 'resolving' | 'resolved' | 'unknown' | 'failed'

const registryPromises = new Map<string, Promise<IconRegistry>>()

async function readRegistry (registryUrl: string): Promise<IconRegistry> {
  const pendingRegistry = registryPromises.get(registryUrl)
  if (pendingRegistry !== undefined) return await pendingRegistry
  const requestedRegistry = requestRegistry(registryUrl)
  registryPromises.set(registryUrl, requestedRegistry)
  // A failure is forgotten rather than kept, so one bad moment does not stop every icon
  // on the page from ever resolving.
  void requestedRegistry.catch(() => { registryPromises.delete(registryUrl) })
  return await requestedRegistry
}

async function requestRegistry (registryUrl: string): Promise<IconRegistry> {
  const response = await window.fetch(registryUrl)
  if (!response.ok) throw new Error(`${registryUrl} answered ${response.status}`)
  const parsedRegistry: unknown = await response.json()
  return readIconRegistry(parsedRegistry, registryUrl)
}

function readIconRegistry (parsedRegistry: unknown, registryUrl: string): IconRegistry {
  if (!isPlainRecord(parsedRegistry)) throw new Error(`${registryUrl} is not a registry object`)
  const { version, icons } = parsedRegistry
  if (!isPlainRecord(icons)) throw new Error(`${registryUrl} carries no icons object`)
  const readEntries: Record<string, IconRegistryEntry> = {}
  Object.entries(icons).forEach(([iconName, parsedEntry]) => {
    const readEntry = readIconRegistryEntry(parsedEntry)
    if (readEntry === null) {
      console.warn(`${registryUrl}: ${iconName} is neither a path nor an object of files, and is skipped.`)
      return
    }
    readEntries[iconName] = readEntry
  })
  return {
    version: typeof version === 'string' ? version : undefined,
    icons: readEntries
  }
}

function readIconRegistryEntry (parsedEntry: unknown): IconRegistryEntry | null {
  if (typeof parsedEntry === 'string') return { canonical: parsedEntry, sizes: {} }
  if (!isPlainRecord(parsedEntry)) return null
  const { canonical, sizes } = parsedEntry
  const readSizes: Record<number, string> = {}
  if (isPlainRecord(sizes)) {
    Object.entries(sizes).forEach(([parsedSize, parsedPath]) => {
      const readSize = Number(parsedSize)
      if (!Number.isFinite(readSize) || readSize <= 0) return
      if (typeof parsedPath !== 'string') return
      readSizes[readSize] = parsedPath
    })
  }
  const readCanonical = typeof canonical === 'string' ? canonical : undefined
  if (readCanonical === undefined && Object.keys(readSizes).length === 0) return null
  return { canonical: readCanonical, sizes: readSizes }
}

function readIconResolution (
  entry: IconRegistryEntry,
  requestedSize: number | null,
  registryUrl: string
): IconResolution | null {
  const availableSizes = Object.keys(entry.sizes ?? {})
    .map(availableSize => Number(availableSize))
    .sort((one, other) => one - other)
  const chosenSize = readChosenSize(availableSizes, requestedSize, entry.canonical !== undefined)
  const chosenPath = chosenSize === null ? entry.canonical : entry.sizes?.[chosenSize]
  if (chosenPath === undefined) return null
  return { requestedSize, chosenSize, url: new URL(chosenPath, registryUrl).href }
}

function readChosenSize (
  availableSizes: number[],
  requestedSize: number | null,
  hasCanonicalFile: boolean
): number | null {
  if (requestedSize === null) return hasCanonicalFile ? null : availableSizes[0] ?? null
  const sizesAtOrBelow = availableSizes.filter(availableSize => availableSize <= requestedSize)
  const largestAtOrBelow = sizesAtOrBelow[sizesAtOrBelow.length - 1]
  if (largestAtOrBelow !== undefined) return largestAtOrBelow
  if (hasCanonicalFile) return null
  // Nothing to scale up and no canonical file: the smallest is the one scaling down the
  // registry leaves no way around, and onResolved says so with chosenSize above requestedSize.
  return availableSizes[0] ?? null
}

function isPlainRecord (value: unknown): value is Record<string, unknown> {
  return isRecord(value) && !Array.isArray(value)
}
