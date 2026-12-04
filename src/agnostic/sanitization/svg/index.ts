import * as Window from '../../misc/crossenv/window/index.js'
import {
  defaultAllowedAttributeNamesPerElement,
  defaultAllowedElementNames,
  defaultGloballyAllowedAttributeNames
} from './types.js'
import type {
  ReplaceIdsOptions,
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
 * Three things hold whatever the options say. No element named `script` or `handler` can
 * be re-admitted. No attribute whose name starts with `on`, in any case, survives. And no
 * value carrying a scheme that can execute — `javascript:`, `vbscript:`, `data:text/html`
 * — survives.
 *
 * Everything else is policy, and every default is the safe setting. Loosening one takes a
 * `dangerously`-prefixed option and hands the caller the responsibility for what gets
 * injected.
 *
 * Ids are carried over as they stand. Two drawings on one page collide on `url(#a)`
 * unless they are namespaced, which is {@link replaceIds}' job, run on the output.
 *
 * @param inputString - The SVG source to sanitize.
 * @param [options] - See {@link SanitizeSvgOptions}.
 * @returns See {@link SanitizeSvgOutput}. `svgElement` is `null`, and `errorMessage` says
 * why, when the source declares a DOCTYPE internal subset, is not well-formed XML, or has
 * a root that is not an `<svg>`.
 * @throws If the window carries no `DOMParser`.
 */
export function sanitizeSvg (
  inputString: string,
  options: SanitizeSvgOptions = {}
): SanitizeSvgOutput {
  const policy = resolvePolicy(options)
  const removals: SvgSanitizationRemoval[] = []
  const sourceGuardMessage = readSourceGuardMessage(inputString)
  if (sourceGuardMessage !== null) {
    return { svgElement: null, errorMessage: sourceGuardMessage, removals }
  }
  const { document, DOMParser: DomParser } = Window.get()
  // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
  const parsedDocument = new DomParser!().parseFromString(inputString, 'image/svg+xml')
  const parseErrorMessage = readParseErrorMessage(parsedDocument)
  if (parseErrorMessage !== null) {
    return { svgElement: null, errorMessage: parseErrorMessage, removals }
  }
  const sourceRoot = parsedDocument.documentElement
  if (sourceRoot.localName !== 'svg') {
    const message = `root element is <${sourceRoot.localName}>, where <svg> was expected`
    return { svgElement: null, errorMessage: message, removals }
  }
  const context: SanitizationContext = {
    policy,
    removals,
    definedIds: collectDefinedIds(sourceRoot)
  }
  const svgElement = buildSanitizedElement(sourceRoot, document, context)
  return { svgElement, errorMessage: null, removals }
}

/**
 * Renames every `id` in a drawing, rewriting what points at one.
 *
 * Two drawings on one page otherwise collide: `url(#a)` resolves to whichever `#a` the
 * document holds first, so the second drawing's gradients, clips and masks silently take
 * the first one's. Renaming reaches an `href`, an `xlink:href` and a `url(#…)` inside any
 * attribute value; a fragment carried by an absolute URL is left alone, naming as it does
 * something in another document.
 *
 * Meant for a tree {@link sanitizeSvg} has already returned, and the element handed in is
 * modified in place.
 *
 * @param svgElement - The root to rename in.
 * @param [options] - See {@link ReplaceIdsOptions}.
 * @returns The name each original `id` was given, whether supplied or generated.
 */
export function replaceIds (
  svgElement: SVGElement,
  options: ReplaceIdsOptions = {}
): Record<string, string> {
  const suppliedReplacements = options.replacements ?? {}
  const generatedIdPrefix = options.generatedIdPrefix ?? `svg-${Math.random().toString(36).slice(2, 8)}-`
  const idReplacements: Record<string, string> = {}
  let generatedCount = 0
  for (const element of walkElements(svgElement)) {
    const originalId = element.getAttribute('id')
    if (originalId === null || idReplacements[originalId] !== undefined) continue
    const suppliedReplacement = suppliedReplacements[originalId]
    if (suppliedReplacement !== undefined) {
      idReplacements[originalId] = suppliedReplacement
      continue
    }
    idReplacements[originalId] = `${generatedIdPrefix}${generatedCount}`
    generatedCount += 1
  }
  // A second walk, because a reference may name an id defined further down the tree.
  for (const element of walkElements(svgElement)) {
    rewriteElementReferences(element, idReplacements)
  }
  return idReplacements
}

type ResolvedPolicy = {
  referencePolicy: NonNullable<SanitizeSvgOptions['referencePolicy']>
  allowedHosts: readonly string[]
  allowedElementNames: string[]
  globallyAllowedAttributeNames: readonly string[]
  allowedAttributeNamesPerElement: Readonly<Record<string, readonly string[]>>
  allowStyleAttribute: boolean
}

type SanitizationContext = {
  policy: ResolvedPolicy
  removals: SvgSanitizationRemoval[]
  definedIds: Set<string>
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
    allowedElementNames,
    globallyAllowedAttributeNames: options.globallyAllowedAttributeNames ?? defaultGloballyAllowedAttributeNames,
    allowedAttributeNamesPerElement: options.allowedAttributeNamesPerElement ?? defaultAllowedAttributeNamesPerElement,
    allowStyleAttribute: options.dangerouslyAllowStyleAttribute === true
  }
}

function readSourceGuardMessage (inputString: string): string | null {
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

// Iterative on purpose: a drawing nests as deeply as its author pleased, and a recursive
// walk would run out of call stack long before it ran out of document.
function * walkElements (root: Element): Generator<Element> {
  const pending: Element[] = [root]
  while (pending.length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const element = pending.pop()!
    yield element
    const children = Array.from(element.children)
    for (let index = children.length - 1; index >= 0; index -= 1) {
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      pending.push(children[index]!)
    }
  }
}

function collectDefinedIds (sourceRoot: Element): Set<string> {
  const definedIds = new Set<string>()
  for (const element of walkElements(sourceRoot)) {
    const definedId = element.getAttribute('id')
    if (definedId !== null) definedIds.add(definedId)
  }
  return definedIds
}

function rewriteElementReferences (element: Element, idReplacements: Record<string, string>): void {
  for (const attribute of Array.from(element.attributes)) {
    const { name: attributeName, value: attributeValue } = attribute
    if (attributeName === 'id') {
      const replacement = idReplacements[attributeValue]
      if (replacement !== undefined) element.setAttribute('id', replacement)
      continue
    }
    const rewritten = rewriteReferenceValue(attributeValue, idReplacements)
    if (rewritten !== attributeValue) element.setAttribute(attributeName, rewritten)
  }
}

function rewriteReferenceValue (attributeValue: string, idReplacements: Record<string, string>): string {
  const trimmedValue = attributeValue.trim()
  if (trimmedValue.startsWith('#')) {
    const replacement = idReplacements[trimmedValue.slice(1)]
    return replacement === undefined ? attributeValue : `#${replacement}`
  }
  if (!attributeValue.includes('url(')) return attributeValue
  return attributeValue.replace(urlFunctionExpression, (
    whole: string,
    single: string | undefined,
    double: string | undefined,
    bare: string | undefined
  ) => {
    const reference = (single ?? double ?? bare ?? '').trim()
    if (!reference.startsWith('#')) return whole
    const replacement = idReplacements[reference.slice(1)]
    return replacement === undefined ? whole : `url(#${replacement})`
  })
}

type PendingBuild = {
  sourceElement: Element
  targetElement: SVGElement
}

function buildSanitizedElement (
  sourceRoot: Element,
  targetDocument: Document,
  context: SanitizationContext
): SVGElement | null {
  const rootName = sourceRoot.localName
  if (!context.policy.allowedElementNames.includes(rootName)) {
    pushRemoval(context, 'element-not-allowed', rootName, null, null)
    return null
  }
  const targetRoot = targetDocument.createElementNS(svgNamespaceUri, rootName)
  copyAllowedAttributes(sourceRoot, targetRoot, context)
  const pending: PendingBuild[] = [{ sourceElement: sourceRoot, targetElement: targetRoot }]
  while (pending.length > 0) {
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const { sourceElement, targetElement } = pending.pop()!
    const descended: PendingBuild[] = []
    for (const childNode of Array.from(sourceElement.childNodes)) {
      if (childNode.nodeType === textNodeType) {
        targetElement.appendChild(targetDocument.createTextNode(childNode.nodeValue ?? ''))
        continue
      }
      if (childNode.nodeType !== elementNodeType) continue
      // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion -- nodeType === elementNodeType just checked above
      const childElement = childNode as Element
      const childName = childElement.localName
      if (!context.policy.allowedElementNames.includes(childName)) {
        pushRemoval(context, 'element-not-allowed', childName, null, null)
        continue
      }
      const targetChild = targetDocument.createElementNS(svgNamespaceUri, childName)
      copyAllowedAttributes(childElement, targetChild, context)
      targetElement.appendChild(targetChild)
      descended.push({ sourceElement: childElement, targetElement: targetChild })
    }
    // Pushed back to front, so popping walks the tree in document order and `removals`
    // comes out in the order a reader would read the drawing.
    for (let index = descended.length - 1; index >= 0; index -= 1) {
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      pending.push(descended[index]!)
    }
  }
  return targetRoot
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
    if (!attributeIsAllowed(elementName, attributeName, context.policy)) {
      pushRemoval(context, 'attribute-not-allowed', elementName, attributeName, attributeValue)
      return
    }
    if (attributeName === 'id') {
      targetElement.setAttribute('id', attributeValue)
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
    if (!referenceIsAllowed(attributeValue, context)) {
      pushRemoval(context, 'reference-not-allowed', elementName, attributeName, attributeValue)
      return null
    }
    return attributeValue
  }
  if (!attributeValue.includes('url(')) return attributeValue
  const references = Array.from(
    attributeValue.matchAll(urlFunctionExpression),
    match => match[1] ?? match[2] ?? match[3] ?? ''
  )
  if (references.some(reference => !referenceIsAllowed(reference, context))) {
    pushRemoval(context, 'reference-not-allowed', elementName, attributeName, attributeValue)
    return null
  }
  return attributeValue
}

function referenceIsAllowed (rawReference: string, context: SanitizationContext): boolean {
  const reference = rawReference.trim()
  if (executableSchemeExpression.test(reference)) return false
  if (reference.startsWith('#')) return context.definedIds.has(reference.slice(1))
  const { referencePolicy, allowedHosts } = context.policy
  if (referencePolicy === 'dangerously-unfiltered') return true
  if (referencePolicy === 'local-only') return false
  const host = readReferenceHost(reference)
  if (host === null) return false
  return allowedHosts.includes(host)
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
