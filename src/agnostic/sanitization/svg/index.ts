import * as Window from '../../misc/crossenv/window/index.js'
import type {
  SanitizeSvgOptions,
  SanitizeSvgOutput,
  SvgContractViolation,
  SvgSanitizationRemoval
} from './types.js'

/**
 * Sanitizes an SVG source string into a DOM element the page can own.
 *
 * The source is parsed inertly with `DOMParser`, so nothing in it ever runs: an
 * `onload` attribute or an embedded `<script>` never reaches a live document. The
 * result is then rebuilt node by node in the SVG namespace, carrying over only what
 * is allowed — a tree is built, never cleaned in place.
 *
 * Elements kept: `svg`, `title`, `desc`, `defs`, `g`, the seven basic shapes,
 * `clipPath`, `mask`, both gradients and `stop`. Everything else goes, `script`,
 * `style`, `foreignObject`, `image`, `use`, `a` and the animation elements among
 * them. Text nodes are kept, every other node type is dropped.
 *
 * Attributes are allowed per element, and four families are refused whatever the
 * element carries them: a name starting with `on` in any case, a URL-bearing name,
 * an inline `style`, and anything sitting in a namespace. A `fill`, `stroke`,
 * `clip-path` or `mask` whose value reaches outside the document through `url()` is
 * refused on its value alone.
 *
 * Under `checkRegistryContract`, the same walk reports what the icon registry
 * contract forbids without it being a security matter — a `stroke`, a colour written
 * in the file, a shape wearing none of the four classes. Those are reported, never
 * removed.
 *
 * @param inputString - The SVG source to sanitize.
 * @param [options] - See {@link SanitizeSvgOptions}.
 * @returns See {@link SanitizeSvgOutput}. `svgElement` is `null` when the source is
 * not well-formed XML or its root is not an `<svg>`, and `parseErrorMessage` says
 * which.
 * @throws Will throw if the current window carries no `DOMParser`.
 */
export function sanitizeSvg (
  inputString: string,
  options: SanitizeSvgOptions = {}
): SanitizeSvgOutput {
  const { maximumDepth = 32, checkRegistryContract = true } = options
  const { document, DOMParser: DomParser } = Window.get()
  if (DomParser === undefined) {
    throw new Error('window carries no DOMParser. Please provide one through Window.set before calling sanitizeSvg.')
  }
  const removals: SvgSanitizationRemoval[] = []
  const contractViolations: SvgContractViolation[] = []
  const parsedDocument = new DomParser().parseFromString(inputString, 'image/svg+xml')
  const parseErrorMessage = readParseErrorMessage(parsedDocument)
  if (parseErrorMessage !== null) {
    return { svgElement: null, parseErrorMessage, removals, contractViolations }
  }
  const sourceRoot = parsedDocument.documentElement
  if (sourceRoot.localName !== 'svg') {
    const message = `root element is <${sourceRoot.localName}>, where <svg> was expected`
    return { svgElement: null, parseErrorMessage: message, removals, contractViolations }
  }
  const svgElement = buildSanitizedElement(sourceRoot, document, maximumDepth, {
    checkRegistryContract,
    removals,
    contractViolations
  })
  return { svgElement, parseErrorMessage: null, removals, contractViolations }
}

type SanitizationContext = {
  checkRegistryContract: boolean
  removals: SvgSanitizationRemoval[]
  contractViolations: SvgContractViolation[]
}

const svgNamespaceUri = 'http://www.w3.org/2000/svg'
const elementNodeType = 1
const textNodeType = 3

const allowedElementNames = [
  'svg', 'title', 'desc', 'defs', 'g',
  'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'clipPath', 'mask',
  'linearGradient', 'radialGradient', 'stop'
]

const shapeElementNames = ['path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon']
const contractClassNames = ['bg', 'fill-1', 'fill-2', 'fill-3']
const colorAttributeNames = ['fill', 'fill-opacity', 'color', 'stop-color', 'stop-opacity']
const urlAttributeNames = ['href', 'xlink:href', 'src', 'action', 'formaction']
const referenceAttributeNames = ['clip-path', 'mask']
const paintAttributeNames = ['fill', 'stroke', 'color', 'stop-color']

const globallyAllowedAttributeNames = [
  'id', 'class', 'transform', 'opacity', 'display', 'visibility',
  'fill', 'fill-opacity', 'fill-rule', 'clip-rule', 'clip-path', 'mask', 'color',
  'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin',
  'stroke-dasharray', 'stroke-dashoffset', 'stroke-opacity', 'stroke-miterlimit',
  'vector-effect', 'paint-order'
]

const allowedAttributeNamesPerElement: Record<string, string[]> = {
  svg: ['viewBox', 'width', 'height', 'preserveAspectRatio'],
  path: ['d', 'pathLength'],
  rect: ['x', 'y', 'width', 'height', 'rx', 'ry'],
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  line: ['x1', 'y1', 'x2', 'y2'],
  polyline: ['points'],
  polygon: ['points'],
  clipPath: ['clipPathUnits'],
  mask: ['maskUnits', 'maskContentUnits', 'x', 'y', 'width', 'height'],
  linearGradient: ['x1', 'y1', 'x2', 'y2', 'gradientUnits', 'gradientTransform', 'spreadMethod'],
  radialGradient: ['cx', 'cy', 'r', 'fx', 'fy', 'gradientUnits', 'gradientTransform', 'spreadMethod'],
  stop: ['offset', 'stop-color', 'stop-opacity']
}

const eventHandlerAttributeExpression = /^on/iv
const urlFunctionExpression = /url\(/iv
const localReferenceExpression = /^url\(\s*#[^\s\)]+\s*\)$/v

function readParseErrorMessage (parsedDocument: Document): string | null {
  const parseErrorElement = parsedDocument.getElementsByTagName('parsererror').item(0)
  if (parseErrorElement === null) return null
  const message = parseErrorElement.textContent.trim()
  return message === '' ? 'the input string is not well-formed XML' : message
}

function buildSanitizedElement (
  sourceElement: Element,
  targetDocument: Document,
  remainingDepth: number,
  context: SanitizationContext
): SVGElement | null {
  const elementName = sourceElement.localName
  if (remainingDepth <= 0) {
    context.removals.push({ reason: 'maximum-depth-reached', elementName, attributeName: null })
    return null
  }
  if (!allowedElementNames.includes(elementName)) {
    context.removals.push({ reason: 'element-not-allowed', elementName, attributeName: null })
    return null
  }
  const targetElement = targetDocument.createElementNS(svgNamespaceUri, elementName)
  copyAllowedAttributes(sourceElement, targetElement, context)
  if (context.checkRegistryContract) collectShapeContractViolation(sourceElement, context)
  Array.from(sourceElement.childNodes).forEach(childNode => {
    if (childNode.nodeType === textNodeType) {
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
    if (context.checkRegistryContract) collectAttributeContractViolations(elementName, attributeName, context)
    // The rebuild supplies the namespace, so a declaration of it is neither carried nor reported.
    if (attributeName === 'xmlns' || attributeName.startsWith('xmlns:')) return
    const reason = readAttributeRemovalReason(elementName, attributeName, attributeValue, attribute.namespaceURI)
    if (reason !== null) {
      context.removals.push({ reason, elementName, attributeName })
      return
    }
    targetElement.setAttribute(attributeName, attributeValue)
  })
}

function readAttributeRemovalReason (
  elementName: string,
  attributeName: string,
  attributeValue: string,
  attributeNamespaceUri: string | null
): SvgSanitizationRemoval['reason'] | null {
  if (eventHandlerAttributeExpression.test(attributeName)) return 'event-handler-attribute'
  if (urlAttributeNames.includes(attributeName.toLowerCase())) return 'url-attribute'
  if (attributeName === 'style') return 'style-attribute'
  if (attributeNamespaceUri !== null) return 'namespaced-attribute'
  if (!attributeIsAllowed(elementName, attributeName)) return 'attribute-not-allowed'
  if (!attributeValueIsAllowed(attributeName, attributeValue)) return 'attribute-value-not-allowed'
  return null
}

function attributeIsAllowed (elementName: string, attributeName: string): boolean {
  if (globallyAllowedAttributeNames.includes(attributeName)) return true
  const elementAttributeNames = allowedAttributeNamesPerElement[elementName]
  if (elementAttributeNames === undefined) return false
  return elementAttributeNames.includes(attributeName)
}

function attributeValueIsAllowed (attributeName: string, attributeValue: string): boolean {
  const trimmedValue = attributeValue.trim()
  if (referenceAttributeNames.includes(attributeName)) {
    return trimmedValue === 'none' || localReferenceExpression.test(trimmedValue)
  }
  if (paintAttributeNames.includes(attributeName) && urlFunctionExpression.test(trimmedValue)) {
    return localReferenceExpression.test(trimmedValue)
  }
  return true
}

function collectAttributeContractViolations (
  elementName: string,
  attributeName: string,
  context: SanitizationContext
): void {
  const { contractViolations } = context
  if (attributeName === 'stroke' || attributeName.startsWith('stroke-')) {
    contractViolations.push({ rule: 'stroke-attribute', elementName, attributeName })
  }
  if (colorAttributeNames.includes(attributeName)) {
    contractViolations.push({ rule: 'color-attribute', elementName, attributeName })
  }
  if (attributeName === 'style') {
    contractViolations.push({ rule: 'style-attribute', elementName, attributeName })
  }
}

function collectShapeContractViolation (sourceElement: Element, context: SanitizationContext): void {
  const elementName = sourceElement.localName
  if (!shapeElementNames.includes(elementName)) return
  const classNames = (sourceElement.getAttribute('class') ?? '')
    .split(/\s+/v)
    .filter(className => className !== '')
  const wearsContractClass = classNames.some(className => contractClassNames.includes(className))
  if (wearsContractClass) return
  context.contractViolations.push({ rule: 'no-fill-class', elementName, attributeName: null })
}
