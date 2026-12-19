import { describe, expect, it } from 'vitest';
import { normalizeEditorLayers } from './editorLayers.js';

const canvas = (w = 10, h = 10) => ({ width: w, height: h });

describe('normalizeEditorLayers', () => {
  it('orders split overlays shade → light → texture with their blends and skips missing parts', () => {
    const shade = canvas();
    const texture = canvas();
    const out = normalizeEditorLayers({ base: canvas(), overlay: { shade, light: null, texture }, details: canvas() }, 0.5);
    expect(out.parts.map((p) => [p.key, p.blend])).toEqual([
      ['shade', 'multiply'],
      ['texture', 'soft-light'],
    ]);
    expect(out.parts[0].image).toBe(shade);
    expect(out.overlay).toBeNull();
    expect(out.scale).toBe(0.5);
  });
  it('accepts a single composited overlay canvas', () => {
    const overlay = canvas();
    const out = normalizeEditorLayers({ base: canvas(), overlay, details: null }, 1);
    expect(out.overlay).toBe(overlay);
    expect(out.parts).toEqual([]);
    expect(out.details).toBeNull();
  });
  it('tolerates empty results', () => {
    expect(normalizeEditorLayers(null, 1)).toMatchObject({ base: null, overlay: null, parts: [], details: null });
  });
});
