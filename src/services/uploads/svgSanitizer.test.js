import { describe, expect, it, vi } from 'vitest';
import { AppError } from '@/utils';
import { canonicalColor } from './svgColors.js';
import { hasExternalUrl, isUnsafeCss } from './svgCss.js';
import { sanitizeSvg } from './svgSanitizer.js';

vi.mock('@/assets/garments', () => import('@/model/__fixtures__/garments.js'));
vi.mock('@/assets/motifs', () => import('@/model/__fixtures__/motifs.js'));
vi.mock('@/assets/prints', () => import('@/model/__fixtures__/prints.js'));
vi.mock('@/assets/borders', () => import('@/model/__fixtures__/borders.js'));
vi.mock('@/assets/textures', () => import('@/model/__fixtures__/textures.js'));

const NS = 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';
const wrap = (body, attrs = 'viewBox="0 0 100 100"') => `<svg ${NS} ${attrs}>${body}</svg>`;
const SHAPE = '<path d="M0 0h10v10z" fill="#C9A15A"/>';

const errorCode = (markup) => {
  try {
    sanitizeSvg(markup);
  } catch (error) {
    return error instanceof AppError ? error.code : `non-app:${error?.message}`;
  }
  return null;
};

/** No executable or fetching construct survives, in any spelling. */
function expectInert(svg) {
  expect(svg).not.toMatch(
    /<script|<foreignObject|<iframe|<object|<embed|<image|<animate|<set\b|<a\b|<switch/i,
  );
  expect(svg).not.toMatch(/\son[a-z]+\s*=/i);
  expect(svg).not.toMatch(/javascript:|vbscript:|data:/i);
  expect(svg).not.toMatch(/https?:\/\/(?!www\.w3\.org)/i);
  expect(svg).not.toMatch(/@import|expression\(/i);
}

describe('sanitizeSvg: keeps clean artwork', () => {
  it('re-serialises, sizes the root and extracts canonical colours', () => {
    const { svg, width, height, colors } = sanitizeSvg(
      wrap(
        `${SHAPE}<circle cx="5" cy="5" r="2" fill="#fff" stroke="RED"/><rect width="1" height="1" fill="rgb(33, 28, 26)"/><path d="M1 1" fill="#c9a15a"/>`,
      ),
    );
    expect(svg.startsWith('<svg')).toBe(true);
    expect(svg).toContain('viewBox="0 0 100 100"');
    expect({ width, height }).toEqual({ width: 100, height: 100 });
    expect(colors).toEqual(['#c9a15a', '#ffffff', '#ff0000', '#211c1a']);
    expect(svg).toContain('fill="#c9a15a"');
    expect(svg).toContain('stroke="#ff0000"');
  });

  it('keeps gradients, clip paths, local <use> and url(#id) paints', () => {
    const { svg } = sanitizeSvg(
      wrap(
        '<defs><linearGradient id="g"><stop offset="0" stop-color="#ABCDEF"/></linearGradient><clipPath id="c"><rect width="5" height="5"/></clipPath><path id="leaf" d="M0 0h2v2z"/></defs>' +
          '<use xlink:href="#leaf"/><use href="&#x23;leaf"/><path d="M0 0h9v9z" fill="url(#g)" clip-path="url(&quot;#c&quot;)"/>',
      ),
    );
    expect(svg).toContain('stop-color="#abcdef"');
    expect(svg).toMatch(/xlink:href="#leaf"/);
    expect(svg).toMatch(/<use href="#leaf"/);
    expect(svg).toContain('fill="url(#g)"');
    expect(svg).toContain('clip-path');
  });

  it('derives a viewBox from width/height with units and bounds huge sizes', () => {
    const mm = sanitizeSvg(`<svg ${NS} width="10mm" height="5mm">${SHAPE}</svg>`);
    expect(mm.width).toBeCloseTo(37.795, 2);
    expect(mm.svg).toMatch(/viewBox="0 0 37.795 18.898"/);
    const huge = sanitizeSvg(wrap(SHAPE, 'viewBox="0 0 100000 50000"'));
    expect(huge).toMatchObject({ width: 4096, height: 2048 });
  });

  it('keeps safe <style> rules and canonicalises their colours', () => {
    const { svg, colors } = sanitizeSvg(
      wrap(
        '<style type="text/css">.a{fill:#ABC}/* note */ g > .b { stroke : Black }</style><path class="a" d="M0 0"/>',
      ),
    );
    expect(svg).toContain('.a{fill:#aabbcc}');
    expect(svg).toContain('stroke : #000000');
    expect(svg).not.toContain('note');
    expect(colors).toEqual(['#aabbcc', '#000000']);
  });
});

describe('sanitizeSvg: strips hostile content', () => {
  it.each([
    ['script element', `<script>alert(1)</script>${SHAPE}`],
    ['script with CDATA', `<script><![CDATA[alert(1)]]></script>${SHAPE}`],
    [
      'prefixed SVG-namespace script',
      `<s:script xmlns:s="http://www.w3.org/2000/svg">alert(1)</s:script>${SHAPE}`,
    ],
    [
      'XHTML-namespaced script',
      `<html:script xmlns:html="http://www.w3.org/1999/xhtml">alert(1)</html:script>${SHAPE}`,
    ],
    [
      'foreignObject with HTML',
      `<foreignObject><body xmlns="http://www.w3.org/1999/xhtml"><iframe src="https://evil.test"/></body></foreignObject>${SHAPE}`,
    ],
    [
      'iframe / object / embed',
      `<iframe src="https://evil.test"/><object data="x.swf"/><embed src="x"/>${SHAPE}`,
    ],
    ['onload / onclick handlers', `<g onclick="alert(1)" ONMOUSEOVER="alert(2)">${SHAPE}</g>`],
    ['javascript: link', `<a href="javascript:alert(1)">${SHAPE}</a>`],
    ['entity-encoded javascript: link', `<a xlink:href="&#106;avascript:alert(1)">${SHAPE}</a>`],
    [
      'external use reference',
      `<use href="https://evil.test/sprite.svg#icon"/><use xlink:href="sprite.svg#a"/>${SHAPE}`,
    ],
    [
      'data:text/html image',
      `<image href="data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg=="/>${SHAPE}`,
    ],
    [
      'external raster image',
      `<image xlink:href="https://evil.test/track.png" width="1" height="1"/>${SHAPE}`,
    ],
    [
      'animation setting href',
      `<a><set attributeName="href" to="javascript:alert(1)"/></a><animate attributeName="x" values="0;1"/>${SHAPE}`,
    ],
    [
      'animateTransform / animateMotion',
      `<animateTransform attributeName="transform"/><animateMotion path="M0 0"/>${SHAPE}`,
    ],
    [
      'style attribute with remote url',
      `<path d="M0 0" style="fill:url(https://evil.test/x.svg#p)"/>${SHAPE}`,
    ],
    [
      'style attribute with CSS escape',
      `<path d="M0 0" style="fill:\\75 rl(https://evil.test)"/>${SHAPE}`,
    ],
    [
      'style attribute with expression',
      `<path d="M0 0" style="width:expression(alert(1))"/>${SHAPE}`,
    ],
    ['style element with @import', `<style>@import url(https://evil.test/x.css);</style>${SHAPE}`],
    [
      'style element with remote background',
      `<style>path{fill:url('https://evil.test/a')}</style>${SHAPE}`,
    ],
    [
      'style element with font-face',
      `<style>@font-face{font-family:x;src:url(https://evil.test/f.woff)}</style>${SHAPE}`,
    ],
    [
      'presentation attribute with remote url',
      `<path d="M0 0" filter="url(https://evil.test/f.svg#f)" mask="url(http://x/m)"/>${SHAPE}`,
    ],
    [
      'data: url in attribute',
      `<path d="M0 0" fill="url(data:image/svg+xml;base64,AAAA)"/>${SHAPE}`,
    ],
    [
      'xml:base and foreign namespaces',
      `<g xml:base="https://evil.test/" xmlns:ev="http://www.w3.org/2001/xml-events" ev:event="click">${SHAPE}</g>`,
    ],
    [
      'comments and processing instructions',
      `<!-- <script>alert(1)</script> --><?xml-stylesheet href="https://evil.test/x.css"?>${SHAPE}`,
    ],
    [
      'vbscript and mixed case',
      `<a href=" JaVaScRiPt:alert(1)"><path d="M0 0" fill="#fff" onLoad="x()"/></a>${SHAPE}`,
    ],
  ])('%s', (_label, body) => {
    const { svg } = sanitizeSvg(wrap(body));
    expectInert(svg);
    expect(svg).toContain('d="M0 0h10v10z"');
  });

  it('strips handlers and unsafe attributes from the root element', () => {
    const { svg } = sanitizeSvg(
      `<svg ${NS} viewBox="0 0 10 10" onload="alert(1)" style="background:url(https://evil.test)">${SHAPE}</svg>`,
    );
    expectInert(svg);
  });

  it('unwraps links and switches but keeps their artwork', () => {
    const { svg } = sanitizeSvg(
      wrap(`<switch><foreignObject><p/></foreignObject><g><a href="#x">${SHAPE}</a></g></switch>`),
    );
    expect(svg).toMatch(/<g><path d="M0 0h10v10z"/);
    expectInert(svg);
  });

  it('removes Inkscape / Sodipodi metadata', () => {
    const { svg } = sanitizeSvg(
      `<svg ${NS} xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd" xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape" viewBox="0 0 10 10"><sodipodi:namedview inkscape:zoom="1"/><g inkscape:label="Layer 1">${SHAPE}</g><metadata>x</metadata></svg>`,
    );
    expect(svg).not.toMatch(/sodipodi|inkscape|metadata/);
  });
});

describe('sanitizeSvg: rejects', () => {
  it('entity tricks (billion laughs, external entities)', () => {
    const lol = `<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY lol "lol"><!ENTITY lol2 "&lol;&lol;&lol;&lol;">]>${wrap('<text>&lol2;</text>')}`;
    expect(errorCode(lol)).toBe('upload/svg-unsafe');
    expect(
      errorCode(
        `<!DOCTYPE svg [<!ENTITY xxe SYSTEM "file:///etc/passwd">]>${wrap('<text>&xxe;</text>')}`,
      ),
    ).toBe('upload/svg-unsafe');
    expect(errorCode(`<!DOCTYPE svg [ ]>${wrap(SHAPE)}`)).toBe('upload/svg-unsafe');
  });

  it('allows a plain public DOCTYPE', () => {
    const doctype =
      '<!DOCTYPE svg PUBLIC "-//W3C//DTD SVG 1.1//EN" "http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd">';
    expect(sanitizeSvg(`${doctype}${wrap(SHAPE)}`).svg).not.toContain('DOCTYPE');
  });

  it('nested <use> expansion', () => {
    const body =
      '<defs><g id="a">' +
      SHAPE +
      '</g><g id="b"><use href="#a"/><use href="#a"/></g></defs><use href="#b"/>';
    expect(errorCode(wrap(body))).toBe('upload/svg-too-complex');
  });

  it('too many elements (refused before parsing)', () => {
    const started = performance.now();
    expect(errorCode(wrap('<path d="M0 0"/>'.repeat(20_001)))).toBe('upload/svg-too-complex');
    expect(performance.now() - started).toBeLessThan(1000);
  });

  it('deep nesting is walked iteratively (no stack overflow)', () => {
    const depth = 1500;
    const { svg } = sanitizeSvg(wrap(`${'<g>'.repeat(depth)}${SHAPE}${'</g>'.repeat(depth)}`));
    expect(svg).toContain('d="M0 0h10v10z"');
  });

  it('invalid, non-SVG or sizeless documents', () => {
    expect(errorCode('<svg><path></svg>')).toBe('upload/svg-invalid');
    expect(errorCode('<svg viewBox="0 0 1 1"/>')).toBe('upload/svg-invalid');
    expect(errorCode('<html xmlns="http://www.w3.org/1999/xhtml"/>')).toBe('upload/svg-invalid');
    expect(errorCode(`<svg ${NS}>${SHAPE}</svg>`)).toBe('upload/svg-no-size');
    expect(errorCode(`<svg ${NS} width="100%" height="100%">${SHAPE}</svg>`)).toBe(
      'upload/svg-no-size',
    );
    expect(errorCode(wrap(SHAPE, 'viewBox="0 0 0 10"'))).toBe('upload/svg-no-size');
    expect(errorCode('')).toBe('upload/svg-invalid');
    expect(errorCode(42)).toBe('upload/svg-invalid');
  });

  it('refuses markup over the size cap without parsing', () => {
    expect(errorCode(wrap(' '.repeat(10 * 1024 * 1024)))).toBe('upload/too-large');
  });
});

describe('helpers', () => {
  it('hasExternalUrl', () => {
    expect(hasExternalUrl('url(#a)')).toBe(false);
    expect(hasExternalUrl("url( '#a' )")).toBe(false);
    expect(hasExternalUrl('url(#a) url(http://x)')).toBe(true);
    expect(hasExternalUrl('url(x.png)')).toBe(true);
    expect(hasExternalUrl('url(')).toBe(true);
    expect(hasExternalUrl('fill:#fff')).toBe(false);
  });

  it('isUnsafeCss', () => {
    expect(isUnsafeCss('.a{fill:url(#g)}')).toBe(false);
    expect(isUnsafeCss('@IMPORT "x"')).toBe(true);
    expect(isUnsafeCss('x{behavior:url(x.htc)}')).toBe(true);
    expect(isUnsafeCss('a{b:c}</style><script>')).toBe(true);
    expect(isUnsafeCss('a{fill:\\23 fff}')).toBe(true);
  });

  it('canonicalColor', () => {
    expect(canonicalColor('#ABC')).toBe('#aabbcc');
    expect(canonicalColor('White')).toBe('#ffffff');
    expect(canonicalColor('rgb(255,0,10)')).toBe('#ff000a');
    expect(canonicalColor('rgba(1,2,3,1)')).toBe('#010203');
    expect(canonicalColor('rgba(1,2,3,0.5)')).toBeNull();
    expect(canonicalColor('constructor')).toBeNull();
    expect(canonicalColor('none')).toBeNull();
    expect(canonicalColor('url(#g)')).toBeNull();
  });
});
