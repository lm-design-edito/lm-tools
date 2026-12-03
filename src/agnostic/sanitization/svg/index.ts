/* eslint-disable no-console */
import * as Window from '../../misc/crossenv/window/index.js'
import {
  defaultAllowedAttributeNamesPerElement,
  defaultAllowedElementNames,
  defaultGloballyAllowedAttributeNames
} from './types.js'
import type {
  SanitizeSvgOptions,
  SanitizeSvgOutput,
  SvgSanitizationRemoval
} from './types.js'

/**
 * Sanitizes an untrusted SVG source into DOM nodes safe to adopt into a document the
 * source must not reach.
 *
 * The source is parsed inertly, as XML, so nothing in it ever runs — an `onload` or an
 * embedded `<script>` never meets a live document. The result is then rebuilt node by
 * node in the SVG namespace, carrying over only allowed elements and attributes: a tree
 * is built, never cleaned in place, which is what mutation-XSS attacks.
 *
 * Four things hold whatever the options say. No element named `script` or `handler` can
 * be re-admitted. No attribute whose name starts with `on`, in any case, survives. No
 * value carrying a scheme that can execute — `javascript:`, `vbscript:`, `data:text/html`
 * — survives. And every `id` is renamed, with every fragment reference rewritten to
 * match, so two sanitized drawings on one page cannot collide on `url(#a)`.
 *
 * Everything else is policy, and every default is the safe setting. Loosening one takes a
 * `dangerously`-prefixed option, warns on the console, and hands the caller the
 * responsibility for what gets injected.
 *
 * @param inputString - The SVG source to sanitize.
 * @param [options] - See {@link SanitizeSvgOptions}.
 * @returns See {@link SanitizeSvgOutput}. `svgElement` is `null`, and `errorMessage` says
 * why, when the source is over length, declares a DOCTYPE internal subset, is not
 * well-formed XML, or has a root that is not an `<svg>`.
 * @throws If the window carries no `DOMParser`.
 */
export function sanitizeSvg (
  inputString: string,
  options: SanitizeSvgOptions = {}
): SanitizeSvgOutput {
  const policy = resolvePolicy(options)
  warnAboutDangerousOptions(options)
  const removals: SvgSanitizationRemoval[] = []
  const idReplacements: Record<string, string> = {}
  const sourceGuardMessage = readSourceGuardMessage(inputString, policy.maximumSourceCharacters)
  if (sourceGuardMessage !== null) {
    return { svgElement: null, errorMessage: sourceGuardMessage, removals, idReplacements }
  }
  const { document, DOMParser: DomParser } = Window.get()
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const parsedDocument = new DomParser!().parseFromString(inputString, 'image/svg+xml')
  const parseErrorMessage = readParseErrorMessage(parsedDocument)
  if (parseErrorMessage !== null) {
    return { svgElement: null, errorMessage: parseErrorMessage, removals, idReplacements }
  }
  const sourceRoot = parsedDocument.documentElement
  if (sourceRoot.localName !== 'svg') {
    const message = `root element is <${sourceRoot.localName}>, where <svg> was expected`
    return { svgElement: null, errorMessage: message, removals, idReplacements }
  }
  const collectedIdReplacements = collectIdReplacements(sourceRoot, policy)
  const context: SanitizationContext = {
    policy,
    removals,
    idReplacements: collectedIdReplacements,
    budget: { remainingNodeCount: policy.maximumOutputNodeCount }
  }
  const svgElement = buildSanitizedElement(sourceRoot, document, policy.maximumElementDepth, context)
  return { svgElement, errorMessage: null, removals, idReplacements: collectedIdReplacements }
}

type ResolvedPolicy = {
  referencePolicy: NonNullable<SanitizeSvgOptions['referencePolicy']>
  allowedHosts: readonly string[]
  suppliedIdReplacements: Record<string, string>
  generatedIdPrefix: string
  allowedElementNames: string[]
  globallyAllowedAttributeNames: readonly string[]
  allowedAttributeNamesPerElement: Readonly<Record<string, readonly string[]>>
  allowStyleAttribute: boolean
  maximumElementDepth: number
  maximumOutputNodeCount: number
  maximumAttributeValueLength: number
  maximumSourceCharacters: number
}

type NodeBudget = { remainingNodeCount: number }

type SanitizationContext = {
  policy: ResolvedPolicy
  removals: SvgSanitizationRemoval[]
  idReplacements: Record<string, string>
  budget: NodeBudget
}

const svgNamespaceUri = 'http://www.w3.org/2000/svg'
const xlinkNamespaceUri = 'http://www.w3.org/1999/xlink'
const elementNodeType = 1
const textNodeType = 3

const neverAllowedElementNames = ['script', 'handler']
/**
 * The SMIL animation elements, let through only by `dangerouslyAllowAnimationElements`.
 */
const animationElementNames = ['animate', 'animateMotion', 'animateTransform', 'set', 'mpath', 'discard']
const urlValuedAttributeNames = ['href', 'xlink:href']
const eventHandlerAttributeExpression = /^on/iv
const executableSchemeExpression = /^\s*(?:(?:javascript|vbscript)\s*:|data\s*:\s*text\/html)/iv
const doctypeInternalSubsetExpression = /<!DOCTYPE[^>\[]*\[/iv
const urlFunctionExpression = /url\(\s*(?:'([^']*)'|"([^"]*)"|([^\)]*))\s*\)/giv
const accessibilityAttributeExpression = /^(?:aria-|data-)/v

function resolvePolicy (options: SanitizeSvgOptions): ResolvedPolicy {
  const baseElementNames = options.allowedElementNames ?? defaultAllowedElementNames
  const allowedElementNames = baseElementNames.filter(name => !neverAllowedElementNames.includes(name))
  if (options.dangerouslyAllowAnimationElements === true) allowedElementNames.push(...animationElementNames)
  if (options.dangerouslyAllowForeignObject === true) allowedElementNames.push('foreignObject')
  if (options.dangerouslyAllowStyleElement === true) allowedElementNames.push('style')
  return {
    referencePolicy: options.referencePolicy ?? 'local-only',
    allowedHosts: options.allowedHosts ?? [],
    suppliedIdReplacements: options.idReplacements ?? {},
    generatedIdPrefix: options.generatedIdPrefix ?? `svg-${Math.random().toString(36).slice(2, 8)}-`,
    allowedElementNames,
    globallyAllowedAttributeNames: options.globallyAllowedAttributeNames ?? defaultGloballyAllowedAttributeNames,
    allowedAttributeNamesPerElement: options.allowedAttributeNamesPerElement ?? defaultAllowedAttributeNamesPerElement,
    allowStyleAttribute: options.dangerouslyAllowStyleAttribute === true,
    maximumElementDepth: options.maximumElementDepth ?? 32,
    maximumOutputNodeCount: options.maximumOutputNodeCount ?? 10000,
    maximumAttributeValueLength: options.maximumAttributeValueLength ?? 10000,
    maximumSourceCharacters: options.maximumSourceCharacters ?? 1000000
  }
}

function warnAboutDangerousOptions (options: SanitizeSvgOptions): void {
  if (options.referencePolicy === 'dangerously-unfiltered') {
    console.warn('sanitizeSvg: referencePolicy is dangerously-unfiltered, so the drawing may fetch from any host it names.')
  }
  // [WIP] an allowed animation element should have its attributeName checked against the target's own allowlist
  if (options.dangerouslyAllowAnimationElements === true) {
    console.warn('sanitizeSvg: SMIL is allowed, and an animation element can write any attribute of its target, event handlers included.')
  }
  if (options.dangerouslyAllowForeignObject === true) {
    console.warn('sanitizeSvg: foreignObject is allowed, and the HTML it carries is not inspected.')
  }
  // [WIP] allowing CSS properly means parsing it, scoping the selectors and filtering url() and @import
  if (options.dangerouslyAllowStyleElement === true) {
    console.warn('sanitizeSvg: the style element is allowed, and its CSS is neither inspected nor scoped, so it reaches the whole host document.')
  }
  if (options.dangerouslyAllowStyleAttribute === true) {
    console.warn('sanitizeSvg: the style attribute is allowed, and its CSS is not inspected.')
  }
  if (options.allowedHosts !== undefined && options.referencePolicy !== 'allowed-hosts') {
    console.warn('sanitizeSvg: allowedHosts is read only under referencePolicy allowed-hosts, and does nothing here.')
  }
}

function readSourceGuardMessage (inputString: string, maximumSourceCharacters: number): string | null {
  if (inputString.length > maximumSourceCharacters) {
    return `source is ${inputString.length} characters, over the ${maximumSourceCharacters} allowed`
  }
  if (doctypeInternalSubsetExpression.test(inputString)) {
    return 'source declares a DOCTYPE internal subset, where entity expansion lives'
  }
  return null
}

function readParseErrorMessage (parsedDocument: Document): string | null {
  const parseErrorElement = parsedDocument.getElementsByTagName('parsererror').item(0)
  if (parseErrorElement === null) return null
  const message = parseErrorElement.textContent.trim()
  return message === '' ? 'source is not well-formed XML' : message
}

function collectIdReplacements (sourceRoot: Element, policy: ResolvedPolicy): Record<string, string> {
  const idReplacements: Record<string, string> = {}
  let generatedCount = 0
  const walk = (element: Element): void => {
    const originalId = element.getAttribute('id')
    if (originalId !== null && idReplacements[originalId] === undefined) {
      const suppliedReplacement = policy.suppliedIdReplacements[originalId]
      if (suppliedReplacement !== undefined) { idReplacements[originalId] = suppliedReplacement } else {
        idReplacements[originalId] = `${policy.generatedIdPrefix}${generatedCount}`
        generatedCount += 1
      }
    }
    Array.from(element.children).forEach(walk)
  }
  walk(sourceRoot)
  return idReplacements
}

function buildSanitizedElement (
  sourceElement: Element,
  targetDocument: Document,
  remainingDepth: number,
  context: SanitizationContext
): SVGElement | null {
  const elementName = sourceElement.localName
  if (remainingDepth <= 0) {
    pushRemoval(context, 'maximum-element-depth-reached', elementName, null, null)
    return null
  }
  const { budget } = context
  if (budget.remainingNodeCount <= 0) {
    pushRemoval(context, 'maximum-output-node-count-reached', elementName, null, null)
    return null
  }
  if (!context.policy.allowedElementNames.includes(elementName)) {
    pushRemoval(context, 'element-not-allowed', elementName, null, null)
    return null
  }
  budget.remainingNodeCount -= 1
  const targetElement = targetDocument.createElementNS(svgNamespaceUri, elementName)
  copyAllowedAttributes(sourceElement, targetElement, context)
  Array.from(sourceElement.childNodes).forEach(childNode => {
    if (childNode.nodeType === textNodeType) {
      if (budget.remainingNodeCount <= 0) {
        pushRemoval(context, 'maximum-output-node-count-reached', elementName, null, null)
        return
      }
      budget.remainingNodeCount -= 1
      targetElement.appendChild(targetDocument.createTextNode(childNode.nodeValue ?? ''))
      return
    }
    if (childNode.nodeType !== elementNodeType) return
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- nodeType === elementNodeType just checked above
    const childElement = childNode as Element
    const sanitizedChild = buildSanitizedElement(childElement, targetDocument, remainingDepth - 1, context)
    if (sanitizedChild !== null) targetElement.appendChild(sanitizedChild)
  })
  return targetElement
}

function copyAllowedAttributes (
  sourceElement: Element,
  targetElement: SVGElement,
  context: SanitizationContext
): void {
  const elementName = sourceElement.localName
  Array.from(sourceElement.attributes).forEach(attribute => {
    const { name: attributeName, value: attributeValue } = attribute
    // The rebuild supplies the namespace, so a declaration of it is neither carried nor reported.
    if (attributeName === 'xmlns' || attributeName.startsWith('xmlns:')) return
    if (eventHandlerAttributeExpression.test(attributeName)) {
      pushRemoval(context, 'event-handler-attribute', elementName, attributeName, attributeValue)
      return
    }
    if (attributeName === 'style' && !context.policy.allowStyleAttribute) {
      pushRemoval(context, 'style-attribute', elementName, attributeName, attributeValue)
      return
    }
    if (attribute.namespaceURI !== null && attribute.namespaceURI !== xlinkNamespaceUri) {
      pushRemoval(context, 'namespaced-attribute', elementName, attributeName, attributeValue)
      return
    }
    if (attributeValue.length > context.policy.maximumAttributeValueLength) {
      pushRemoval(context, 'attribute-value-too-long', elementName, attributeName, null)
      return
    }
    if (!attributeIsAllowed(elementName, attributeName, context.policy)) {
      pushRemoval(context, 'attribute-not-allowed', elementName, attributeName, attributeValue)
      return
    }
    if (attributeName === 'id') {
      const replacement = context.idReplacements[attributeValue]
      if (replacement !== undefined) targetElement.setAttribute('id', replacement)
      return
    }
    const resolvedValue = resolveAttributeValue(attributeName, attributeValue, context, elementName)
    if (resolvedValue === null) return
    targetElement.setAttribute(attributeName, resolvedValue)
  })
}

function attributeIsAllowed (elementName: string, attributeName: string, policy: ResolvedPolicy): boolean {
  if (accessibilityAttributeExpression.test(attributeName)) return true
  if (policy.globallyAllowedAttributeNames.includes(attributeName)) return true
  if (attributeName === 'style' && policy.allowStyleAttribute) return true
  const elementAttributeNames = policy.allowedAttributeNamesPerElement[elementName]
  if (elementAttributeNames === undefined) return false
  return elementAttributeNames.includes(attributeName)
}

function resolveAttributeValue (
  attributeName: string,
  attributeValue: string,
  context: SanitizationContext,
  elementName: string
): string | null {
  if (executableSchemeExpression.test(attributeValue)) {
    pushRemoval(context, 'dangerous-url-scheme', elementName, attributeName, attributeValue)
    return null
  }
  if (urlValuedAttributeNames.includes(attributeName)) {
    const resolvedReference = resolveReference(attributeValue, context)
    if (resolvedReference === null) {
      pushRemoval(context, 'reference-not-allowed', elementName, attributeName, attributeValue)
      return null
    }
    return resolvedReference
  }
  if (!attributeValue.includes('url(')) return attributeValue
  const refusedReferences: string[] = []
  const rewrittenValue = attributeValue.replace(urlFunctionExpression, (
    whole: string,
    single: string | undefined,
    double: string | undefined,
    bare: string | undefined
  ) => {
    const reference = single ?? double ?? bare ?? ''
    const resolvedReference = resolveReference(reference, context)
    if (resolvedReference === null) {
      refusedReferences.push(reference)
      return whole
    }
    return `url(${resolvedReference})`
  })
  if (refusedReferences.length > 0) {
    pushRemoval(context, 'reference-not-allowed', elementName, attributeName, attributeValue)
    return null
  }
  return rewrittenValue
}

function resolveReference (rawReference: string, context: SanitizationContext): string | null {
  const reference = rawReference.trim()
  if (executableSchemeExpression.test(reference)) return null
  if (reference.startsWith('#')) {
    const replacement = context.idReplacements[reference.slice(1)]
    return replacement === undefined ? null : `#${replacement}`
  }
  const { referencePolicy, allowedHosts } = context.policy
  if (referencePolicy === 'dangerously-unfiltered') return reference
  if (referencePolicy === 'local-only') return null
  const host = readReferenceHost(reference)
  if (host === null) return null
  return allowedHosts.includes(host) ? reference : null
}

function readReferenceHost (reference: string): string | null {
  try { return new URL(reference).host } catch { return null }
}

function pushRemoval (
  context: SanitizationContext,
  reason: SvgSanitizationRemoval['reason'],
  elementName: string,
  attributeName: string | null,
  value: string | null
): void {
  context.removals.push({ reason, elementName, attributeName, value })
}
