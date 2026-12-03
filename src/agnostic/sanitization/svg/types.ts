/**
 * How a reference leaving the drawing is treated.
 *
 * - `local-only`: only a `#id` defined inside the same drawing survives.
 * - `allowed-hosts`: the above, plus an absolute URL whose host is in `allowedHosts`.
 * - `dangerously-unfiltered`: every reference survives, which lets the drawing reach
 *   any host it names. A script-bearing scheme is still refused.
 */
export type SvgReferencePolicy = 'local-only' | 'allowed-hosts' | 'dangerously-unfiltered'

/**
 * Why a node or an attribute did not make it into the sanitized tree.
 *
 * - `element-not-allowed`: the element name is outside the allowed set.
 * - `maximum-element-depth-reached`: the subtree ran past `maximumElementDepth`.
 * - `maximum-output-node-count-reached`: the drawing holds more nodes than `maximumOutputNodeCount`.
 * - `event-handler-attribute`: the attribute name starts with `on`, in any case.
 * - `style-attribute`: an inline `style`, allowed only through its own option.
 * - `namespaced-attribute`: the attribute sits in a namespace, `xlink:href` excepted.
 * - `attribute-not-allowed`: the name is outside the allowed set for its element.
 * - `attribute-value-too-long`: the value is longer than `maximumAttributeValueLength`.
 * - `reference-not-allowed`: the value names something the reference policy refuses.
 * - `dangerous-url-scheme`: the value carries a scheme that can execute, refused under every policy.
 */
export type SvgSanitizationRemovalReason =
  | 'element-not-allowed'
  | 'maximum-element-depth-reached'
  | 'maximum-output-node-count-reached'
  | 'event-handler-attribute'
  | 'style-attribute'
  | 'namespaced-attribute'
  | 'attribute-not-allowed'
  | 'attribute-value-too-long'
  | 'reference-not-allowed'
  | 'dangerous-url-scheme'

/**
 * One node or attribute the sanitizer refused to carry over.
 *
 * @property reason - What the removal answers to.
 * @property elementName - The element it happened on, by its local name.
 * @property attributeName - The attribute removed, or `null` when a whole element went.
 * @property value - The refused value, when the removal is about one.
 */
export type SvgSanitizationRemoval = {
  reason: SvgSanitizationRemovalReason
  elementName: string
  attributeName: string | null
  value: string | null
}

/**
 * Configuration for `sanitizeSvg`. Every default is the safe setting: an option that
 * loosens one is named `dangerously`, warns when used, and moves the responsibility
 * for what gets injected to the caller.
 *
 * @property referencePolicy - How a reference leaving the drawing is treated. Default `local-only`.
 * @property allowedHosts - Hosts a reference may name, read only under `allowed-hosts`.
 * @property idReplacements - The new name to give an `id`, by its original name. Any
 * `id` absent from the record is given a generated name instead.
 * @property generatedIdPrefix - What a generated name starts with. Default is a per-call token.
 * @property allowedElementNames - Replaces {@link defaultAllowedElementNames}.
 * @property globallyAllowedAttributeNames - Replaces {@link defaultGloballyAllowedAttributeNames}.
 * @property allowedAttributeNamesPerElement - Replaces {@link defaultAllowedAttributeNamesPerElement}.
 * @property dangerouslyAllowAnimationElements - Lets SMIL through. An animation element
 * can write any attribute of its target, event handlers included, and that value is not checked.
 * @property dangerouslyAllowForeignObject - Lets `foreignObject` through, and with it arbitrary
 * HTML that this sanitizer does not inspect.
 * @property dangerouslyAllowStyleElement - Lets `<style>` through, its CSS uninspected. CSS in an
 * inline drawing is not scoped to it, so that CSS reaches the whole host document.
 * @property dangerouslyAllowStyleAttribute - Lets an inline `style` through, its CSS uninspected.
 * @property maximumElementDepth - Nesting levels walked before a subtree is dropped. Default 32.
 * @property maximumOutputNodeCount - Elements and text nodes kept before the rest is dropped. Default 10000.
 * @property maximumAttributeValueLength - Characters in one attribute value. Default 10000.
 * @property maximumSourceCharacters - Characters in the source string, not bytes. Default 1000000.
 */
export type SanitizeSvgOptions = {
  referencePolicy?: SvgReferencePolicy
  allowedHosts?: readonly string[]
  idReplacements?: Record<string, string>
  generatedIdPrefix?: string
  allowedElementNames?: readonly string[]
  globallyAllowedAttributeNames?: readonly string[]
  allowedAttributeNamesPerElement?: Readonly<Record<string, readonly string[]>>
  dangerouslyAllowAnimationElements?: boolean
  dangerouslyAllowForeignObject?: boolean
  dangerouslyAllowStyleElement?: boolean
  dangerouslyAllowStyleAttribute?: boolean
  maximumElementDepth?: number
  maximumOutputNodeCount?: number
  maximumAttributeValueLength?: number
  maximumSourceCharacters?: number
}

/**
 * What `sanitizeSvg` returns.
 *
 * @property svgElement - The sanitized root, or `null` when the source could not be used.
 * @property errorMessage - Why the source could not be used, or `null` when it could.
 * @property removals - Everything refused, in walk order.
 * @property idReplacements - The name each original `id` was given, whether supplied or generated.
 */
export type SanitizeSvgOutput = {
  svgElement: SVGElement | null
  errorMessage: string | null
  removals: SvgSanitizationRemoval[]
  idReplacements: Record<string, string>
}

/**
 * The element names a drawing keeps by default: the structure, the seven basic shapes,
 * text, the paint servers, the clipping and masking elements, and the filter primitives.
 *
 * Absent on purpose, each behind its own option: the SMIL animation elements, `foreignObject`
 * and `style`. Absent with no way back: `script` and `handler`.
 */
export const defaultAllowedElementNames = [
  'svg', 'g', 'defs', 'symbol', 'use', 'switch', 'a', 'title', 'desc', 'metadata',
  'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'textPath', 'image',
  'clipPath', 'mask', 'marker', 'pattern',
  'linearGradient', 'radialGradient', 'stop',
  'filter', 'feBlend', 'feColorMatrix', 'feComponentTransfer', 'feComposite',
  'feConvolveMatrix', 'feDiffuseLighting', 'feDisplacementMap', 'feDistantLight',
  'feDropShadow', 'feFlood', 'feFuncA', 'feFuncB', 'feFuncG', 'feFuncR',
  'feGaussianBlur', 'feImage', 'feMerge', 'feMergeNode', 'feMorphology', 'feOffset',
  'fePointLight', 'feSpecularLighting', 'feSpotLight', 'feTile', 'feTurbulence'
] as const

/**
 * The attribute names allowed on any element by default: the core identifiers and the
 * SVG presentation attributes. An `aria-` or `data-` prefixed name is allowed too, by
 * its prefix rather than by this list.
 */
export const defaultGloballyAllowedAttributeNames = [
  'id', 'class', 'lang', 'tabindex', 'role', 'transform', 'transform-origin',
  'alignment-baseline', 'baseline-shift', 'clip', 'clip-path', 'clip-rule',
  'color', 'color-interpolation', 'color-interpolation-filters', 'cursor', 'direction',
  'display', 'dominant-baseline', 'fill', 'fill-opacity', 'fill-rule', 'filter',
  'flood-color', 'flood-opacity', 'font-family', 'font-size', 'font-size-adjust',
  'font-stretch', 'font-style', 'font-variant', 'font-weight', 'image-rendering',
  'letter-spacing', 'lighting-color', 'marker-end', 'marker-mid', 'marker-start',
  'mask', 'opacity', 'overflow', 'paint-order', 'pointer-events', 'shape-rendering',
  'stop-color', 'stop-opacity', 'stroke', 'stroke-dasharray', 'stroke-dashoffset',
  'stroke-linecap', 'stroke-linejoin', 'stroke-miterlimit', 'stroke-opacity',
  'stroke-width', 'text-anchor', 'text-decoration', 'text-rendering', 'vector-effect',
  'visibility', 'word-spacing', 'writing-mode'
] as const

const smilAttributeNames = [
  'attributeName', 'attributeType', 'from', 'to', 'by', 'values', 'dur', 'begin', 'end',
  'repeatCount', 'repeatDur', 'calcMode', 'keyTimes', 'keySplines', 'restart',
  'additive', 'accumulate', 'href', 'xlink:href'
]

/**
 * The attribute names allowed on one element by default, on top of
 * {@link defaultGloballyAllowedAttributeNames}: the geometry each element reads, and the
 * inputs each filter primitive takes.
 */
export const defaultAllowedAttributeNamesPerElement: Readonly<Record<string, readonly string[]>> = {
  svg: ['viewBox', 'width', 'height', 'x', 'y', 'preserveAspectRatio', 'version'],
  symbol: ['viewBox', 'width', 'height', 'x', 'y', 'preserveAspectRatio', 'refX', 'refY'],
  use: ['href', 'xlink:href', 'x', 'y', 'width', 'height'],
  a: ['href', 'xlink:href', 'target', 'rel'],
  image: ['href', 'xlink:href', 'x', 'y', 'width', 'height', 'preserveAspectRatio', 'crossorigin'],
  path: ['d', 'pathLength'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry', 'pathLength'],
  circle: ['cx', 'cy', 'r', 'pathLength'],
  ellipse: ['cx', 'cy', 'rx', 'ry', 'pathLength'],
  line: ['x1', 'y1', 'x2', 'y2', 'pathLength'],
  polyline: ['points', 'pathLength'],
  polygon: ['points', 'pathLength'],
  text: ['x', 'y', 'dx', 'dy', 'rotate', 'textLength', 'lengthAdjust'],
  tspan: ['x', 'y', 'dx', 'dy', 'rotate', 'textLength', 'lengthAdjust'],
  textPath: ['href', 'xlink:href', 'startOffset', 'method', 'spacing', 'side', 'path'],
  clipPath: ['clipPathUnits'],
  mask: ['maskUnits', 'maskContentUnits', 'x', 'y', 'width', 'height'],
  marker: ['markerUnits', 'markerWidth', 'markerHeight', 'refX', 'refY', 'orient', 'viewBox', 'preserveAspectRatio'],
  pattern: ['patternUnits', 'patternContentUnits', 'patternTransform', 'x', 'y', 'width', 'height', 'viewBox', 'preserveAspectRatio', 'href', 'xlink:href'],
  linearGradient: ['x1', 'y1', 'x2', 'y2', 'gradientUnits', 'gradientTransform', 'spreadMethod', 'href', 'xlink:href'],
  radialGradient: ['cx', 'cy', 'r', 'fx', 'fy', 'fr', 'gradientUnits', 'gradientTransform', 'spreadMethod', 'href', 'xlink:href'],
  stop: ['offset'],
  filter: ['x', 'y', 'width', 'height', 'filterUnits', 'primitiveUnits'],
  feBlend: ['in', 'in2', 'mode', 'result', 'x', 'y', 'width', 'height'],
  feColorMatrix: ['in', 'type', 'values', 'result', 'x', 'y', 'width', 'height'],
  feComponentTransfer: ['in', 'result', 'x', 'y', 'width', 'height'],
  feComposite: ['in', 'in2', 'operator', 'k1', 'k2', 'k3', 'k4', 'result', 'x', 'y', 'width', 'height'],
  feConvolveMatrix: ['in', 'order', 'kernelMatrix', 'divisor', 'bias', 'targetX', 'targetY', 'edgeMode', 'preserveAlpha', 'result', 'x', 'y', 'width', 'height'],
  feDiffuseLighting: ['in', 'surfaceScale', 'diffuseConstant', 'result', 'x', 'y', 'width', 'height'],
  feDisplacementMap: ['in', 'in2', 'scale', 'xChannelSelector', 'yChannelSelector', 'result', 'x', 'y', 'width', 'height'],
  feDistantLight: ['azimuth', 'elevation'],
  feDropShadow: ['in', 'dx', 'dy', 'stdDeviation', 'result', 'x', 'y', 'width', 'height'],
  feFlood: ['result', 'x', 'y', 'width', 'height'],
  feFuncA: ['type', 'tableValues', 'slope', 'intercept', 'amplitude', 'exponent', 'offset'],
  feFuncB: ['type', 'tableValues', 'slope', 'intercept', 'amplitude', 'exponent', 'offset'],
  feFuncG: ['type', 'tableValues', 'slope', 'intercept', 'amplitude', 'exponent', 'offset'],
  feFuncR: ['type', 'tableValues', 'slope', 'intercept', 'amplitude', 'exponent', 'offset'],
  feGaussianBlur: ['in', 'stdDeviation', 'edgeMode', 'result', 'x', 'y', 'width', 'height'],
  feImage: ['href', 'xlink:href', 'preserveAspectRatio', 'result', 'x', 'y', 'width', 'height'],
  feMerge: ['result', 'x', 'y', 'width', 'height'],
  feMergeNode: ['in'],
  feMorphology: ['in', 'operator', 'radius', 'result', 'x', 'y', 'width', 'height'],
  feOffset: ['in', 'dx', 'dy', 'result', 'x', 'y', 'width', 'height'],
  fePointLight: ['x', 'y', 'z'],
  feSpecularLighting: ['in', 'surfaceScale', 'specularConstant', 'specularExponent', 'result', 'x', 'y', 'width', 'height'],
  feSpotLight: ['x', 'y', 'z', 'pointsAtX', 'pointsAtY', 'pointsAtZ', 'specularExponent', 'limitingConeAngle'],
  feTile: ['in', 'result', 'x', 'y', 'width', 'height'],
  feTurbulence: ['baseFrequency', 'numOctaves', 'seed', 'stitchTiles', 'type', 'result', 'x', 'y', 'width', 'height'],
  animate: smilAttributeNames,
  animateMotion: [...smilAttributeNames, 'path', 'keyPoints', 'rotate', 'origin'],
  animateTransform: [...smilAttributeNames, 'type'],
  set: smilAttributeNames,
  mpath: ['href', 'xlink:href'],
  discard: ['begin', 'href', 'xlink:href']
}

/**
 * The SMIL animation elements, let through only by `dangerouslyAllowAnimationElements`.
 */
export const animationElementNames = [
  'animate', 'animateMotion', 'animateTransform', 'set', 'mpath', 'discard'
] as const
