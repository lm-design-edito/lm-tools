import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { JSDOM } from 'jsdom'
import * as Window from '../../misc/crossenv/window/index.js'
import { sanitizeSvg } from './index.js'

const svgNamespaceUri = 'http://www.w3.org/2000/svg'
const icon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'
  + '<rect class="bg" width="24" height="24" />'
  + '<path class="fill-1" d="M4 12h16" />'
  + '</svg>'

describe('sanitizeSvg', () => {
  beforeEach(() => Window.set(new JSDOM().window))
  afterEach(() => Window.unset())

  describe('a conforming icon', () => {
    it('keeps the root, its viewBox and both shapes', () => {
      const { svgElement, parseErrorMessage } = sanitizeSvg(icon)
      expect(parseErrorMessage).toBeNull()
      expect(svgElement?.localName).toBe('svg')
      expect(svgElement?.getAttribute('viewBox')).toBe('0 0 24 24')
      expect(svgElement?.children).toHaveLength(2)
      expect(svgElement?.querySelector('path')?.getAttribute('d')).toBe('M4 12h16')
    })

    it('builds the tree in the SVG namespace', () => {
      const { svgElement } = sanitizeSvg(icon)
      expect(svgElement?.namespaceURI).toBe(svgNamespaceUri)
      expect(svgElement?.firstElementChild?.namespaceURI).toBe(svgNamespaceUri)
    })

    it('reports neither a removal nor a contract violation', () => {
      const { removals, contractViolations } = sanitizeSvg(icon)
      expect(removals).toHaveLength(0)
      expect(contractViolations).toHaveLength(0)
    })

    it('keeps text inside a title', () => {
      const { svgElement } = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><title>arrow</title></svg>')
      expect(svgElement?.querySelector('title')?.textContent).toBe('arrow')
    })
  })

  describe('what the CSP cannot stop', () => {
    it('drops an event handler attribute on the root', () => {
      const { svgElement, removals } = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)" />')
      expect(svgElement?.hasAttribute('onload')).toBe(false)
      expect(removals).toMatchObject([{ reason: 'event-handler-attribute', elementName: 'svg', attributeName: 'onload' }])
    })

    it('drops an event handler attribute whatever its case', () => {
      const { removals } = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect onLoad="alert(1)" /></svg>')
      expect(removals).toMatchObject([{ reason: 'event-handler-attribute', attributeName: 'onLoad' }])
    })

    it('drops an embedded script element', () => {
      const source = '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect class="bg" /></svg>'
      const { svgElement, removals } = sanitizeSvg(source)
      expect(svgElement?.querySelector('script')).toBeNull()
      expect(svgElement?.children).toHaveLength(1)
      expect(removals).toMatchObject([{ reason: 'element-not-allowed', elementName: 'script' }])
    })

    it('drops foreignObject, image and use', () => {
      const source = '<svg xmlns="http://www.w3.org/2000/svg">'
        + '<foreignObject><div /></foreignObject><image /><use /></svg>'
      const { svgElement, removals } = sanitizeSvg(source)
      expect(svgElement?.children).toHaveLength(0)
      expect(removals).toMatchObject([{ elementName: 'foreignObject' }, { elementName: 'image' }, { elementName: 'use' }])
    })

    it('drops a URL-bearing attribute on an allowed element', () => {
      const source = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink">'
        + '<path class="fill-1" href="javascript:alert(1)" xlink:href="#elsewhere" /></svg>'
      const { svgElement, removals } = sanitizeSvg(source)
      expect(svgElement?.querySelector('path')?.hasAttribute('href')).toBe(false)
      expect(removals).toMatchObject([{ reason: 'url-attribute' }, { reason: 'url-attribute' }])
    })

    it('drops an inline style', () => {
      const { svgElement, removals } = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg" style="color:red" />')
      expect(svgElement?.hasAttribute('style')).toBe(false)
      expect(removals).toMatchObject([{ reason: 'style-attribute' }])
    })

    it('drops a paint reaching outside the document, and keeps a local one', () => {
      const source = '<svg xmlns="http://www.w3.org/2000/svg">'
        + '<rect class="bg" fill="url(https://elsewhere.example/x)" />'
        + '<path class="fill-1" fill="url(#local)" /></svg>'
      const { svgElement, removals } = sanitizeSvg(source)
      expect(svgElement?.querySelector('rect')?.hasAttribute('fill')).toBe(false)
      expect(svgElement?.querySelector('path')?.getAttribute('fill')).toBe('url(#local)')
      expect(removals).toMatchObject([{ reason: 'attribute-value-not-allowed', elementName: 'rect', attributeName: 'fill' }])
    })

    it('drops an unknown attribute on an allowed element', () => {
      const { removals } = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><rect class="bg" onwhatever="x" ping="x" /></svg>')
      expect(removals).toMatchObject([{ attributeName: 'onwhatever' }, { attributeName: 'ping' }])
    })

    it('carries the namespace without reporting the declaration as a removal', () => {
      const { svgElement, removals } = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg" />')
      expect(svgElement?.namespaceURI).toBe(svgNamespaceUri)
      expect(removals).toHaveLength(0)
    })
  })

  describe('an unusable source', () => {
    it('refuses a string that is not well-formed XML', () => {
      const { svgElement, parseErrorMessage } = sanitizeSvg('<svg><rect></svg>')
      expect(svgElement).toBeNull()
      expect(parseErrorMessage).not.toBeNull()
    })

    it('refuses a root that is not an svg', () => {
      const { svgElement, parseErrorMessage } = sanitizeSvg('<div xmlns="http://www.w3.org/1999/xhtml" />')
      expect(svgElement).toBeNull()
      expect(parseErrorMessage).toBe('root element is <div>, where <svg> was expected')
    })

    it('stops at the maximum depth', () => {
      const source = '<svg xmlns="http://www.w3.org/2000/svg"><g><g><rect class="bg" /></g></g></svg>'
      const { svgElement, removals } = sanitizeSvg(source, { maximumDepth: 2 })
      expect(svgElement?.querySelector('rect')).toBeNull()
      expect(removals).toMatchObject([{ reason: 'maximum-depth-reached' }])
    })
  })

  describe('the registry contract', () => {
    it('reports a stroke without removing it', () => {
      const source = '<svg xmlns="http://www.w3.org/2000/svg"><path class="fill-1" stroke="black" stroke-width="2" /></svg>'
      const { svgElement, contractViolations } = sanitizeSvg(source)
      expect(svgElement?.querySelector('path')?.getAttribute('stroke')).toBe('black')
      expect(contractViolations).toMatchObject([{ attributeName: 'stroke' }, { attributeName: 'stroke-width' }])
    })

    it('reports a colour written in the file', () => {
      const source = '<svg xmlns="http://www.w3.org/2000/svg"><rect class="bg" fill="red" fill-opacity="0.5" /></svg>'
      const { contractViolations } = sanitizeSvg(source)
      expect(contractViolations).toMatchObject([
        { rule: 'color-attribute', attributeName: 'fill' },
        { rule: 'color-attribute', attributeName: 'fill-opacity' }
      ])
    })

    it('reports a shape wearing none of the four classes', () => {
      const source = '<svg xmlns="http://www.w3.org/2000/svg"><rect class="bg" /><circle class="decoration" /></svg>'
      const { contractViolations } = sanitizeSvg(source)
      expect(contractViolations).toMatchObject([{ rule: 'no-fill-class', elementName: 'circle' }])
    })

    it('says nothing about a group, which is no shape', () => {
      const { contractViolations } = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg"><g><rect class="bg" /></g></svg>')
      expect(contractViolations).toHaveLength(0)
    })

    it('stays silent when the check is off', () => {
      const source = '<svg xmlns="http://www.w3.org/2000/svg"><path stroke="black" fill="red" /></svg>'
      const { contractViolations } = sanitizeSvg(source, { checkRegistryContract: false })
      expect(contractViolations).toHaveLength(0)
    })
  })
})
