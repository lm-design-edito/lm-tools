import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { JSDOM } from 'jsdom'
import * as Window from '../../misc/crossenv/window/index.js'
import {
  replaceIds,
  sanitizeSvg
} from './index.js'
import { defaultAllowedElementNames } from './types.js'
import type { SanitizeSvgOptions } from './types.js'

const svgNamespaceUri = 'http://www.w3.org/2000/svg'
const openingTag = '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 24 24">'

function wrap (inner: string): string {
  return `${openingTag}${inner}</svg>`
}

describe('sanitizeSvg', () => {
  beforeEach(() => { Window.set(new JSDOM().window) })
  afterEach(() => { Window.unset() })

  describe('a drawing it keeps', () => {
    it('keeps the root, its viewBox and its shapes', () => {
      const { svgElement, errorMessage } = sanitizeSvg(wrap('<rect width="24" height="24" /><path d="M4 12h16" />'))
      expect(errorMessage).toBeNull()
      expect(svgElement?.getAttribute('viewBox')).toBe('0 0 24 24')
      expect(svgElement?.children).toHaveLength(2)
      expect(svgElement?.querySelector('path')?.getAttribute('d')).toBe('M4 12h16')
    })

    it('builds the tree in the SVG namespace', () => {
      const { svgElement } = sanitizeSvg(wrap('<g><circle cx="1" cy="2" r="3" /></g>'))
      expect(svgElement?.namespaceURI).toBe(svgNamespaceUri)
      expect(svgElement?.querySelector('circle')?.namespaceURI).toBe(svgNamespaceUri)
    })

    it('keeps text, gradients and filter primitives', () => {
      const inner = '<defs><linearGradient x1="0"><stop offset="0" stop-color="red" /></linearGradient>'
        + '<filter><feGaussianBlur in="SourceGraphic" stdDeviation="2" /></filter></defs>'
        + '<text x="2" y="3" font-size="12">hello</text>'
      const { svgElement, removals } = sanitizeSvg(wrap(inner))
      expect(removals).toHaveLength(0)
      expect(svgElement?.querySelector('text')?.textContent).toBe('hello')
      expect(svgElement?.querySelector('stop')?.getAttribute('stop-color')).toBe('red')
      expect(svgElement?.querySelector('feGaussianBlur')?.getAttribute('stdDeviation')).toBe('2')
    })

    it('keeps aria and data attributes by their prefix', () => {
      const { svgElement } = sanitizeSvg(wrap('<rect aria-hidden="true" data-role="background" />'))
      expect(svgElement?.querySelector('rect')?.getAttribute('aria-hidden')).toBe('true')
      expect(svgElement?.querySelector('rect')?.getAttribute('data-role')).toBe('background')
    })

    it('carries the namespace without reporting the declaration', () => {
      const { svgElement, removals } = sanitizeSvg('<svg xmlns="http://www.w3.org/2000/svg" />')
      expect(svgElement?.namespaceURI).toBe(svgNamespaceUri)
      expect(removals).toHaveLength(0)
    })
  })

  describe('what no option can re-admit', () => {
    it('drops an event handler attribute, whatever its case', () => {
      const { svgElement, removals } = sanitizeSvg(wrap('<rect onload="alert(1)" onCLICK="alert(2)" />'))
      expect(svgElement?.querySelector('rect')?.hasAttribute('onload')).toBe(false)
      expect(removals).toMatchObject([
        { reason: 'event-handler-attribute', attributeName: 'onload' },
        { reason: 'event-handler-attribute', attributeName: 'onCLICK' }
      ])
    })

    it('drops a script element even when the allowlist names it', () => {
      const { svgElement, removals } = sanitizeSvg(wrap('<script>alert(1)</script><rect />'), {
        allowedElementNames: [...defaultAllowedElementNames, 'script']
      })
      expect(svgElement?.querySelector('script')).toBeNull()
      expect(removals).toMatchObject([{ reason: 'element-not-allowed', elementName: 'script' }])
    })

    it('drops a javascript: reference under every policy', () => {
      const source = wrap('<a href="javascript:alert(1)"><rect /></a>')
      const { svgElement, removals } = sanitizeSvg(source, { referencePolicy: 'dangerously-unfiltered' })
      expect(svgElement?.querySelector('a')?.hasAttribute('href')).toBe(false)
      expect(removals).toMatchObject([{ reason: 'dangerous-url-scheme', attributeName: 'href' }])
    })

    it('drops a data:text/html reference', () => {
      const { removals } = sanitizeSvg(wrap('<image href="data:text/html,hello" />'), {
        referencePolicy: 'dangerously-unfiltered'
      })
      expect(removals).toMatchObject([{ reason: 'dangerous-url-scheme' }])
    })
  })

  describe('references', () => {
    it('refuses an external reference under local-only', () => {
      const { svgElement, removals } = sanitizeSvg(wrap('<image href="https://elsewhere.example/p.png" />'))
      expect(svgElement?.querySelector('image')?.hasAttribute('href')).toBe(false)
      expect(removals).toMatchObject([{ reason: 'reference-not-allowed', attributeName: 'href' }])
    })

    it('refuses an external url() inside a paint value', () => {
      const { svgElement, removals } = sanitizeSvg(wrap('<rect fill="url(https://elsewhere.example/x)" />'))
      expect(svgElement?.querySelector('rect')?.hasAttribute('fill')).toBe(false)
      expect(removals).toMatchObject([{ reason: 'reference-not-allowed', attributeName: 'fill' }])
    })

    it('keeps a host named under allowed-hosts', () => {
      const { svgElement, removals } = sanitizeSvg(wrap('<image href="https://cdn.example/p.png" />'), {
        referencePolicy: 'allowed-hosts',
        allowedHosts: ['cdn.example']
      })
      expect(svgElement?.querySelector('image')?.getAttribute('href')).toBe('https://cdn.example/p.png')
      expect(removals).toHaveLength(0)
    })

    it('refuses a host not named under allowed-hosts', () => {
      const { removals } = sanitizeSvg(wrap('<image href="https://elsewhere.example/p.png" />'), {
        referencePolicy: 'allowed-hosts',
        allowedHosts: ['cdn.example']
      })
      expect(removals).toMatchObject([{ reason: 'reference-not-allowed' }])
    })

    it('keeps everything under dangerously-unfiltered', () => {
      const { svgElement } = sanitizeSvg(wrap('<image href="https://elsewhere.example/p.png" />'), {
        referencePolicy: 'dangerously-unfiltered'
      })
      expect(svgElement?.querySelector('image')?.getAttribute('href')).toBe('https://elsewhere.example/p.png')
    })

    it('drops a fragment pointing at an id the drawing does not define', () => {
      const { svgElement, removals } = sanitizeSvg(wrap('<rect clip-path="url(#absent)" />'))
      expect(svgElement?.querySelector('rect')?.hasAttribute('clip-path')).toBe(false)
      expect(removals).toMatchObject([{ reason: 'reference-not-allowed', attributeName: 'clip-path' }])
    })
  })

  describe('ids', () => {
    it('carries an id over as it stands', () => {
      const inner = '<defs><clipPath id="a"><rect /></clipPath></defs><rect clip-path="url(#a)" />'
      const { svgElement } = sanitizeSvg(wrap(inner))
      expect(svgElement?.querySelector('clipPath')?.getAttribute('id')).toBe('a')
      expect(svgElement?.querySelector('rect[clip-path]')?.getAttribute('clip-path')).toBe('url(#a)')
    })
  })

  describe('the escape hatches', () => {
    it('drops SMIL by default and keeps it under its option', () => {
      const source = wrap('<rect><set attributeName="onclick" to="alert(1)" /></rect>')
      expect(sanitizeSvg(source).removals).toMatchObject([{ reason: 'element-not-allowed', elementName: 'set' }])
      const allowed = sanitizeSvg(source, { dangerouslyAllowAnimationElements: true })
      expect(allowed.svgElement?.querySelector('set')?.getAttribute('attributeName')).toBe('onclick')
    })

    it('drops style and keeps it under its options', () => {
      const source = wrap('<style>* { display: none }</style><rect style="fill:red" />')
      expect(sanitizeSvg(source).removals).toMatchObject([
        { reason: 'element-not-allowed', elementName: 'style' },
        { reason: 'style-attribute', attributeName: 'style' }
      ])
      const allowed = sanitizeSvg(source, {
        dangerouslyAllowStyleElement: true,
        dangerouslyAllowStyleAttribute: true
      })
      expect(allowed.svgElement?.querySelector('style')?.textContent).toBe('* { display: none }')
      expect(allowed.svgElement?.querySelector('rect')?.getAttribute('style')).toBe('fill:red')
    })

  })

  describe('an unusable source', () => {
    it('refuses a DOCTYPE internal subset', () => {
      const source = '<!DOCTYPE svg [<!ENTITY a "boom">]><svg xmlns="http://www.w3.org/2000/svg" />'
      const { svgElement, errorMessage } = sanitizeSvg(source)
      expect(svgElement).toBeNull()
      expect(errorMessage).toContain('DOCTYPE internal subset')
    })

    it('refuses a string that is not well-formed XML', () => {
      const { svgElement, errorMessage } = sanitizeSvg('<svg><rect></svg>')
      expect(svgElement).toBeNull()
      expect(errorMessage).not.toBeNull()
    })

    it('refuses a root that is not an svg', () => {
      const { errorMessage } = sanitizeSvg('<div xmlns="http://www.w3.org/1999/xhtml" />')
      expect(errorMessage).toBe('root element is <div>, where <svg> was expected')
    })
  })

  describe('a deeply nested drawing', () => {
    it('sanitizes 5000 levels of nesting without running out of call stack', () => {
      const depth = 5000
      const inner = `${'<g>'.repeat(depth)}<rect />${'</g>'.repeat(depth)}`
      const { svgElement, errorMessage } = sanitizeSvg(wrap(inner))
      expect(errorMessage).toBeNull()
      expect(svgElement?.querySelector('rect')).not.toBeNull()
    })
  })
})

describe('replaceIds', () => {
  beforeEach(() => { Window.set(new JSDOM().window) })
  afterEach(() => { Window.unset() })

  function sanitizedRoot (inner: string, options?: SanitizeSvgOptions): SVGElement {
    const { svgElement } = sanitizeSvg(wrap(inner), options)
    if (svgElement === null) throw new Error('the fixture did not survive sanitization')
    return svgElement
  }

  it('renames every id and rewrites the references to match', () => {
    const root = sanitizedRoot('<defs><clipPath id="a"><rect /></clipPath></defs><rect clip-path="url(#a)" />')
    const idReplacements = replaceIds(root)
    const newId = idReplacements.a
    expect(newId).toBeDefined()
    expect(newId).not.toBe('a')
    expect(root.querySelector('clipPath')?.getAttribute('id')).toBe(newId)
    expect(root.querySelector('rect[clip-path]')?.getAttribute('clip-path')).toBe(`url(#${newId})`)
  })

  it('rewrites an href fragment', () => {
    const root = sanitizedRoot('<defs><clipPath id="a"><rect /></clipPath></defs><use href="#a" />')
    const { a: newId } = replaceIds(root)
    expect(root.querySelector('use')?.getAttribute('href')).toBe(`#${newId}`)
  })

  it('uses the names the caller supplies', () => {
    const root = sanitizedRoot('<defs><clipPath id="a"><rect /></clipPath></defs><use href="#a" />')
    const idReplacements = replaceIds(root, { replacements: { a: 'chosen' } })
    expect(idReplacements).toMatchObject({ a: 'chosen' })
    expect(root.querySelector('use')?.getAttribute('href')).toBe('#chosen')
  })

  it('generates a name for an id the caller left out', () => {
    const root = sanitizedRoot('<defs><clipPath id="a"><rect /></clipPath><mask id="b"><rect /></mask></defs>')
    const idReplacements = replaceIds(root, {
      replacements: { a: 'chosen' },
      generatedIdPrefix: 'generated-'
    })
    expect(idReplacements).toMatchObject({ a: 'chosen', b: 'generated-0' })
  })

  it('leaves the fragment of an absolute url alone', () => {
    const root = sanitizedRoot('<defs><clipPath id="a"><rect /></clipPath></defs><image href="https://cdn.example/p.svg#a" />', {
      referencePolicy: 'allowed-hosts',
      allowedHosts: ['cdn.example']
    })
    replaceIds(root)
    expect(root.querySelector('image')?.getAttribute('href')).toBe('https://cdn.example/p.svg#a')
  })
})
