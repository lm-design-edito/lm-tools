/**
 * How a reference leaving the drawing is treated.
 *
 * - `local-only`: only a `#id` defined inside the same drawing survives.
 * - `allowed-hosts`: the above, plus an absolute URL whose host is in `allowedHosts`.
 * - `dangerously-unfiltered`: every reference survives, which lets the drawing reach
 *   any host it names. A script-bearing scheme is still refused.
 */
type SvgReferencePolicy = 'local-only' | 'allowed-hosts' | 'dangerously-unfiltered'

/**
 * Why a node or an attribute did not make it into the sanitized tree.
 *
 * - `element-not-allowed`: the element name is outside the allowed set.
 * - `event-handler-attribute`: the attribute name starts with `on`, in any case.
 * - `style-attribute`: an inline `style`, allowed only through its own option.
 * - `namespaced-attribute`: the attribute sits in a namespace, `xlink:href` excepted.
 * - `attribute-not-allowed`: the name is outside the allowed set for its element.
 * - `reference-not-allowed`: the value names something the reference policy refuses.
 * - `dangerous-url-scheme`: the value carries a scheme that can execute, refused under every policy.
 */
export type SvgSanitizationRemovalReason =
  | 'element-not-allowed'
  | 'event-handler-attribute'
  | 'style-attribute'
  | 'namespaced-attribute'
  | 'attribute-not-allowed'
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
 * loosens one is named `dangerously` and moves the responsibility for what gets
 * injected to the caller.
 *
 * @property referencePolicy - How a reference leaving the drawing is treated. Default `local-only`.
 * @property allowedHosts - Hosts a reference may name, read only under `allowed-hosts`.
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
 */
export type SanitizeSvgOptions = {
  referencePolicy?: SvgReferencePolicy
  allowedHosts?: readonly string[]
  allowedElementNames?: readonly string[]
  globallyAllowedAttributeNames?: readonly string[]
  allowedAttributeNamesPerElement?: Readonly<Record<string, readonly string[]>>
  dangerouslyAllowAnimationElements?: boolean
  dangerouslyAllowForeignObject?: boolean
  dangerouslyAllowStyleElement?: boolean
  dangerouslyAllowStyleAttribute?: boolean
}

/**
 * What `sanitizeSvg` returns.
 *
 * @property svgElement - The sanitized root, or `null` when the source could not be used.
 * @property errorMessage - Why the source could not be used, or `null` when it could.
 * @property removals - Everything refused, in walk order.
 */
export type SanitizeSvgOutput = {
  svgElement: SVGElement | null
  errorMessage: string | null
  removals: SvgSanitizationRemoval[]
}

/**
 * Configuration for `replaceIds`.
 *
 * @property replacements - The new name to give an `id`, by its original name. An `id`
 * absent from the record is given a generated name instead.
 * @property generatedIdPrefix - What a generated name starts with, before the counter.
 * Default is a per-call token.
 */
export type ReplaceIdsOptions = {
  replacements?: Record<string, string>
  generatedIdPrefix?: string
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
 * The attribute names allowed on any element by default: the core identifiers, the SVG
 * presentation attributes, the geometry every shape reads, and the inputs the filter
 * primitives and the animation elements take. An `aria-` or `data-` prefixed name is
 * allowed too, by its prefix rather than by this list.
 *
 * Flat, so a name here is allowed whatever element carries it: a `d` on a `<rect>` is
 * kept and ignored by the renderer. What is narrowed per element is the url-valued
 * names, in {@link defaultAllowedAttributeNamesPerElement}.
 */
export const defaultGloballyAllowedAttributeNames = [
  'id', 'class', 'lang', 'tabindex', 'role', 'transform', 'transform-origin',
  'alignment-baseline', 'baseline-shift', 'clip', 'clip-path', 'clip-rule', 'color',
  'color-interpolation', 'color-interpolation-filters', 'cursor', 'direction', 'display',
  'dominant-baseline', 'fill', 'fill-opacity', 'fill-rule', 'filter', 'flood-color',
  'flood-opacity', 'font-family', 'font-size', 'font-size-adjust', 'font-stretch',
  'font-style', 'font-variant', 'font-weight', 'image-rendering', 'letter-spacing',
  'lighting-color', 'marker-end', 'marker-mid', 'marker-start', 'mask', 'opacity',
  'overflow', 'paint-order', 'pointer-events', 'shape-rendering', 'stop-color',
  'stop-opacity', 'stroke', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap',
  'stroke-linejoin', 'stroke-miterlimit', 'stroke-opacity', 'stroke-width', 'text-anchor',
  'text-decoration', 'text-rendering', 'vector-effect', 'visibility', 'word-spacing',
  'writing-mode', 'accumulate', 'additive', 'amplitude', 'attributeName', 'attributeType',
  'azimuth', 'baseFrequency', 'begin', 'bias', 'by', 'calcMode', 'clipPathUnits',
  'crossorigin', 'cx', 'cy', 'd', 'diffuseConstant', 'divisor', 'dur', 'dx', 'dy',
  'edgeMode', 'elevation', 'end', 'exponent', 'filterUnits', 'fr', 'from', 'fx', 'fy',
  'gradientTransform', 'gradientUnits', 'height', 'in', 'in2', 'intercept', 'k1', 'k2', 'k3',
  'k4', 'kernelMatrix', 'keyPoints', 'keySplines', 'keyTimes', 'lengthAdjust',
  'limitingConeAngle', 'markerHeight', 'markerUnits', 'markerWidth', 'maskContentUnits',
  'maskUnits', 'method', 'mode', 'numOctaves', 'offset', 'operator', 'order', 'orient',
  'origin', 'path', 'pathLength', 'patternContentUnits', 'patternTransform', 'patternUnits',
  'points', 'pointsAtX', 'pointsAtY', 'pointsAtZ', 'preserveAlpha', 'preserveAspectRatio',
  'primitiveUnits', 'r', 'radius', 'refX', 'refY', 'rel', 'repeatCount', 'repeatDur',
  'restart', 'result', 'rotate', 'rx', 'ry', 'scale', 'seed', 'side', 'slope', 'spacing',
  'specularConstant', 'specularExponent', 'spreadMethod', 'startOffset', 'stdDeviation',
  'stitchTiles', 'surfaceScale', 'tableValues', 'target', 'targetX', 'targetY', 'textLength',
  'to', 'type', 'values', 'version', 'viewBox', 'width', 'x', 'x1', 'x2', 'xChannelSelector',
  'y', 'y1', 'y2', 'yChannelSelector', 'z'
] as const

const referenceAttributeNames = ['href', 'xlink:href']

/**
 * The attribute names allowed on one element only, on top of
 * {@link defaultGloballyAllowedAttributeNames}: the url-valued ones, which is the whole
 * list worth keeping per element. A reference can reach another document, so where one
 * may appear at all is a policy decision, where the rest of an element's vocabulary is
 * not. Every value here is still read against `referencePolicy`.
 */
export const defaultAllowedAttributeNamesPerElement: Readonly<Record<string, readonly string[]>> = {
  use: referenceAttributeNames,
  a: referenceAttributeNames,
  image: referenceAttributeNames,
  textPath: referenceAttributeNames,
  pattern: referenceAttributeNames,
  linearGradient: referenceAttributeNames,
  radialGradient: referenceAttributeNames,
  feImage: referenceAttributeNames,
  animate: referenceAttributeNames,
  animateMotion: referenceAttributeNames,
  animateTransform: referenceAttributeNames,
  set: referenceAttributeNames,
  mpath: referenceAttributeNames,
  discard: referenceAttributeNames
}
