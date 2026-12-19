import { describe, expect, it } from 'vitest';
import { buildMotifSvg, escapeAttribute, resolveMotifColors } from './svg.js';
import { extractSvgColors, recolorSvg, vectorColorMap } from './recolor.js';
import { sizeSvgMarkup } from './rasterize.js';

const MOTIF = {
  id: 'fixture-star',
  size: [200, 100],
  defaultColors: { primary: '#6B1E2E', secondary: '#a8823f', accent: '#2f6b4f', ink: '#211c1a' },
  shapes: [
    { d: 'M0 0 L200 0 L100 100 Z', fill: 'primary' },
    { d: 'M10 10 L20 20', fill: 'none', stroke: 'ink', strokeWidth: 2.5 },
    { d: 'M50 50 L60 60 Z', fill: 'accent', opacity: 0.4, fillRule: 'evenodd' },
    { d: 'M1 1 L2 2 Z', fill: 'unknown-slot' },
    { d: '', fill: 'primary' },
  ],
};

describe('buildMotifSvg', () => {
  it('builds standalone markup with the motif viewBox and requested pixel size', () => {
    const svg = buildMotifSvg(MOTIF, {}, { width: 512, height: 256 });
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" width="512" height="256"')).toBe(true);
    expect(svg.endsWith('</svg>')).toBe(true);
    expect(buildMotifSvg(MOTIF)).not.toMatch(/<svg[^>]*\swidth=/);
  });

  it('resolves slots: valid overrides win, invalid ones fall back to the defaults', () => {
    const svg = buildMotifSvg(MOTIF, { primary: 'rgb(255, 0, 0)', ink: 'javascript:alert(1)' });
    expect(svg).toContain('d="M0 0 L200 0 L100 100 Z" fill="#ff0000"');
    expect(svg).toContain('stroke="#211c1a" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"');
    expect(svg).not.toContain('javascript');
  });

  it('writes opacity, fill rule, none fills and skips empty shapes', () => {
    const svg = buildMotifSvg(MOTIF, {});
    expect(svg).toContain('fill="#2f6b4f" fill-rule="evenodd" opacity="0.4"');
    expect(svg).toContain('d="M10 10 L20 20" fill="none" stroke=');
    expect(svg).toContain('d="M1 1 L2 2 Z" fill="none"');
    expect(svg.match(/<path /g)).toHaveLength(4);
  });

  it('escapes attribute values so path data cannot break out of the markup', () => {
    const svg = buildMotifSvg({ ...MOTIF, shapes: [{ d: 'M0 0"/><script>alert(1)</script><path d="', fill: 'primary' }] });
    expect(svg).not.toContain('<script>');
    expect(svg).toContain('&quot;/&gt;&lt;script&gt;');
    expect(escapeAttribute(`a&b<c>"d'`)).toBe('a&amp;b&lt;c&gt;&quot;d&#39;');
  });

  it('rejects invalid motif definitions', () => {
    expect(() => buildMotifSvg({ size: [0, 10], shapes: [] })).toThrow(TypeError);
    expect(() => buildMotifSvg(null)).toThrow(TypeError);
  });

  it('falls back to charcoal when neither override nor default is a colour', () => {
    expect(resolveMotifColors({ defaultColors: {} }, {})).toEqual({
      primary: '#211c1a',
      secondary: '#211c1a',
      accent: '#211c1a',
      ink: '#211c1a',
    });
  });
});

const UPLOAD = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
<style>.a{fill:#FF0000}.b{ stroke: rgb(0,0,255) !important; }</style>
<rect class="a" width="10" height="10"/>
<path fill="#f00" data-fill="#123456" d="M0 0"/>
<path style="fill:green;stroke-width:2;stroke:#0000ff" d="M1 1"/>
<linearGradient id="g"><stop offset="0" stop-color="#ABCDEF"/></linearGradient>
<path fill="url(#g)" stroke="none" color="currentColor" d="M2 2"/>
</svg>`;

describe('extractSvgColors', () => {
  it('finds distinct colours in attributes, style attributes and style blocks, in document order', () => {
    expect(extractSvgColors(UPLOAD)).toEqual(['#ff0000', '#0000ff', '#008000', '#abcdef']);
  });

  it('ignores none, currentColor, url() paints and non-strings', () => {
    expect(extractSvgColors('<svg><path fill="none" stroke="currentColor" color="url(#a)"/></svg>')).toEqual([]);
    expect(extractSvgColors(null)).toEqual([]);
  });
});

describe('recolorSvg', () => {
  it('replaces mapped colours wherever they appear, whatever syntax they were written in', () => {
    const out = recolorSvg(UPLOAD, { '#ff0000': '#6b1e2e', blue: 'rgb(168, 130, 63)' });
    expect(out).toContain('.a{fill:#6b1e2e}');
    expect(out).toContain('stroke: #a8823f !important');
    expect(out).toContain('<path fill="#6b1e2e" data-fill="#123456"');
    expect(out).toContain('stroke:#a8823f"');
    expect(out).toContain('stop-color="#ABCDEF"');
    expect(extractSvgColors(out)).toEqual(['#6b1e2e', '#a8823f', '#008000', '#abcdef']);
  });

  it('leaves markup unchanged for empty or invalid maps', () => {
    expect(recolorSvg(UPLOAD, {})).toBe(UPLOAD);
    expect(recolorSvg(UPLOAD, { '#ff0000': 'not-a-colour' })).toBe(UPLOAD);
    expect(recolorSvg(null, {})).toBe('');
  });
});

describe('vectorColorMap', () => {
  it('maps the first four upload colours to the slots and honours explicit hex keys', () => {
    const asset = { colors: ['#ff0000', '#0000ff', '#008000'] };
    expect(vectorColorMap(asset, { primary: '#111111', accent: '#333333', ink: '#444444', '#008000': '#555' })).toEqual({
      '#ff0000': '#111111',
      '#008000': '#555555',
    });
    expect(vectorColorMap(asset, null)).toEqual({});
  });
});

describe('sizeSvgMarkup', () => {
  it('sets the pixel size on the root element only', () => {
    const out = sizeSvgMarkup('<svg viewBox="0 0 10 10" width="100%" height="5"><svg width="3"/></svg>', 64, 32);
    expect(out.startsWith('<svg width="64" height="32" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">')).toBe(true);
    expect(out).toContain('<svg width="3"/>');
  });

  it('derives a viewBox from absolute width and height when there is none', () => {
    expect(sizeSvgMarkup('<svg xmlns="http://www.w3.org/2000/svg" width="40px" height="20">', 80, 40)).toBe(
      '<svg width="80" height="40" viewBox="0 0 40 20" xmlns="http://www.w3.org/2000/svg">',
    );
  });
});

describe('recolouring real-world SVG markup', () => {
  // Icon-set style: no fill anywhere, so every shape is the SVG default black.
  const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 2l3 7h7l-6 4 2 7-6-4-6 4 2-7-6-4h7z"/><circle cx="12" cy="12" r="2"/></svg>`;
  // Illustrator export: classes in a <style> block, a group fill, one shape inheriting it, one unpainted.
  const ILLUSTRATOR = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><style>.cls-1{fill:#c8102e;}.cls-2{fill:none;stroke:#231f20;stroke-miterlimit:10;}</style></defs><g id="Layer_1"><path class="cls-1" d="M0 0h50v50H0z"/><path class="cls-2" d="M50 50h50v50H50z"/><g fill="#1b4f72"><rect x="60" width="20" height="20"/></g></g></svg>`;
  // Inkscape: style attributes everywhere, plus a currentColor stroke with no color set.
  const INKSCAPE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 50 50"><g style="fill:#e0a526;fill-opacity:1;stroke:none"><path d="M0 0h10v10z"/></g><path style="fill:none;stroke:currentColor;stroke-width:2" d="M0 20h40"/></svg>`;
  // Masks keep their black: recolouring must not turn a mask's default-black content into colour.
  const MASKED = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><mask id="m"><rect width="10" height="10" fill="#fff"/><circle cx="5" cy="5" r="2"/></mask><path mask="url(#m)" d="M0 0h10v10H0z"/></svg>`;

  it('reports the implicit black of unpainted shapes, after the explicit colours', () => {
    expect(extractSvgColors(ICON)).toEqual(['#000000']);
    expect(extractSvgColors(ILLUSTRATOR)).toEqual(['#c8102e', '#231f20', '#1b4f72']);
    expect(extractSvgColors(INKSCAPE)).toEqual(['#e0a526', '#000000']);
    expect(extractSvgColors(MASKED)).toEqual(['#ffffff', '#000000']);
  });

  it('recolours implicit black through the root, so unpainted shapes inherit the new colour', () => {
    const out = recolorSvg(ICON, { '#000000': '#6b1e2e' });
    expect(out).toMatch(/^<svg fill="#6b1e2e" xmlns=/);
    expect(extractSvgColors(out)).toEqual(['#6b1e2e']);
  });

  it('recolours class rules and inherited group fills, leaving the rest alone', () => {
    const out = recolorSvg(ILLUSTRATOR, { '#c8102e': '#2a6f97', '#1b4f72': '#d4a017' });
    expect(out).toContain('.cls-1{fill:#2a6f97;}');
    expect(out).toContain('<g fill="#d4a017">');
    expect(out).toContain('stroke:#231f20');
    // Every shape is painted explicitly or by inheritance: no root fill is added.
    expect(recolorSvg(ILLUSTRATOR, { '#000000': '#ffffff' })).not.toMatch(/<svg fill=/);
  });

  it('recolours currentColor through the root color, and keeps masks black', () => {
    expect(recolorSvg(INKSCAPE, { '#000000': '#335577' })).toMatch(/^<svg color="#335577"/);
    const masked = recolorSvg(MASKED, { '#000000': '#ff8800' });
    expect(masked).toMatch(/^<svg fill="#ff8800"/);
    expect(masked).toContain('<mask fill="#000000" id="m">');
  });
});
