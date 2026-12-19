import { describe, expect, it } from 'vitest';
import { AppError } from '@/utils';
import { GARMENTS, buildGarmentPreviewSvg, getGarment } from './index.js';

const parse = (markup) => new DOMParser().parseFromString(markup, 'image/svg+xml');

describe('buildGarmentPreviewSvg', () => {
  it.each(GARMENTS.map((g) => [g.id]))('draws both views of %s as well-formed SVG', (id) => {
    const g = getGarment(id);
    for (const viewId of ['front', 'back']) {
      const doc = parse(buildGarmentPreviewSvg(g, viewId));
      expect(doc.querySelector('parsererror')).toBeNull();
      const svg = doc.documentElement;
      expect(svg.getAttribute('role')).toBe('img');
      expect(svg.getAttribute('viewBox')).toBe('0 0 1200 1500');
      const drawn = new Set(
        [...doc.querySelectorAll('[data-region]')].map((n) => n.getAttribute('data-region')),
      );
      g.views[viewId].regions.forEach((r) => expect(drawn.has(r.id)).toBe(true));
    }
  });

  it('uses the original colours by default and accepts overrides', () => {
    const kurta = getGarment('kurta');
    const doc = parse(
      buildGarmentPreviewSvg(kurta, 'front', { colors: { 'front-body': '#123456' } }),
    );
    expect(doc.querySelector('[data-region="front-body"]').getAttribute('fill')).toBe('#123456');
    expect(doc.querySelector('[data-region="collar"]').getAttribute('fill')).toBe(
      kurta.defaults.regions.collar.color,
    );
  });

  it('draws only default-visible bands unless asked for all, and can hide one', () => {
    const kurta = getGarment('kurta');
    const bands = (options) =>
      parse(buildGarmentPreviewSvg(kurta, 'front', options)).querySelectorAll('[data-border]');
    expect([...bands()].map((n) => n.getAttribute('data-border'))).toEqual([
      'sleeve-border',
      'sleeve-border',
    ]);
    expect(bands({ borders: 'all' }).length).toBe(kurta.views.front.borders.length);
    expect(bands({ borders: 'none' }).length).toBe(0);
    expect(bands({ borderColors: { 'sleeve-border': null } }).length).toBe(0);
  });

  it('ignores colours and text that are not safe', () => {
    const markup = buildGarmentPreviewSvg(getGarment('saree'), 'front', {
      colors: { body: '"/><script>alert(1)</script>' },
      ink: 'red;}',
      title: '<b>Saree</b> & "quotes"',
      idPrefix: 'x" onload="y',
    });
    expect(markup).not.toContain('<script>');
    expect(markup).not.toMatch(/\sonload=/);
    expect(markup).not.toContain('red;}');
    expect(parse(markup).querySelector('title').textContent).toBe('<b>Saree</b> & "quotes"');
  });

  it('fits the frame to the garment on request', () => {
    const svg = parse(
      buildGarmentPreviewSvg(getGarment('shirt'), 'front', { frame: 'garment', padding: 20 }),
    ).documentElement;
    const [, , width, height] = svg.getAttribute('viewBox').split(' ').map(Number);
    expect(width).toBeLessThan(1200);
    expect(height).toBeLessThan(800);
  });

  it('gives clip paths unique ids so several previews can share a page', () => {
    const a = buildGarmentPreviewSvg(getGarment('kurta'), 'front');
    const b = buildGarmentPreviewSvg(getGarment('kurta'), 'front');
    const id = (m) => /clipPath id="([^"]+)"/.exec(m)[1];
    expect(id(a)).not.toBe(id(b));
  });

  it('refuses an unknown view with a user-facing error', () => {
    expect(() => buildGarmentPreviewSvg(getGarment('kurta'), 'side')).toThrow(AppError);
    expect(() => buildGarmentPreviewSvg(null, 'front')).toThrow(AppError);
  });
});
