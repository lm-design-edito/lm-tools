/**
 * Why a node or an attribute was dropped from the sanitized tree.
 *
 * - `element-not-allowed`: the element name sits outside the allowed set.
 * - `maximum-depth-reached`: the subtree ran deeper than `maximumDepth`.
 * - `event-handler-attribute`: the attribute name starts with `on`, in any case.
 * - `url-attribute`: the attribute carries a URL — `href`, `xlink:href`, `src`.
 * - `style-attribute`: an inline `style`, which a sanitized drawing never needs.
 * - `namespaced-attribute`: the attribute belongs to a namespace of its own.
 * - `attribute-not-allowed`: the name sits outside the allowed set for its element.
 * - `attribute-value-not-allowed`: the name is allowed, the value reaches outside the document.
 */
export type SvgSanitizationRemovalReason =
  | 'element-not-allowed'
  | 'maximum-depth-reached'
  | 'event-handler-attribute'
  | 'url-attribute'
  | 'style-attribute'
  | 'namespaced-attribute'
  | 'attribute-not-allowed'
  | 'attribute-value-not-allowed'

/**
 * One node or attribute the sanitizer refused to carry over.
 *
 * @property reason - What the removal answers to.
 * @property elementName - The element the removal happened on, by its local name.
 * @property attributeName - The attribute removed, or `null` when a whole element went.
 */
export type SvgSanitizationRemoval = {
  reason: SvgSanitizationRemovalReason
  elementName: string
  attributeName: string | null
}

/**
 * What the icon registry contract forbids, none of which is a security matter.
 *
 * - `stroke-attribute`: a `stroke` or a `stroke-*`, which no registry icon carries.
 * - `color-attribute`: a colour written in the file rather than left to the consumer.
 * - `style-attribute`: an inline `style`, the usual way a colour gets smuggled in.
 * - `no-fill-class`: a shape wearing none of `bg`, `fill-1`, `fill-2`, `fill-3`.
 */
export type SvgContractViolationRule =
  | 'stroke-attribute'
  | 'color-attribute'
  | 'style-attribute'
  | 'no-fill-class'

/**
 * One departure from the icon registry contract, reported and never acted upon.
 *
 * @property rule - The contract rule the drawing departs from.
 * @property elementName - The element concerned, by its local name.
 * @property attributeName - The attribute concerned, or `null` for a rule about the element itself.
 */
export type SvgContractViolation = {
  rule: SvgContractViolationRule
  elementName: string
  attributeName: string | null
}

/**
 * Configuration for `sanitizeSvg`.
 *
 * @property maximumDepth - How deep the walk goes before dropping a subtree. Default is 32.
 * @property checkRegistryContract - Whether to report contract violations. Default is `true`.
 */
export type SanitizeSvgOptions = {
  maximumDepth?: number
  checkRegistryContract?: boolean
}

/**
 * What `sanitizeSvg` returns.
 *
 * @property svgElement - The sanitized root, or `null` when the source could not be used.
 * @property parseErrorMessage - Why the source could not be used, or `null` when it could.
 * @property removals - Everything the sanitizer refused to carry over, in walk order.
 * @property contractViolations - Everything the registry contract forbids, in walk order.
 */
export type SanitizeSvgOutput = {
  svgElement: SVGElement | null
  parseErrorMessage: string | null
  removals: SvgSanitizationRemoval[]
  contractViolations: SvgContractViolation[]
}
