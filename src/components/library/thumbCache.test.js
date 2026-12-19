import { describe, expect, it, vi } from 'vitest';
import { colorsKey, createThumbCache, svgToDataUrl } from './thumbCache.js';

describe('createThumbCache', () => {
  it('renders once per key and shares in-flight work', async () => {
    const cache = createThumbCache(4);
    const render = vi.fn(async () => 'data:a');
    const [a, b] = await Promise.all([cache.get('k', render), cache.get('k', render)]);
    expect(a).toBe('data:a');
    expect(b).toBe('data:a');
    expect(render).toHaveBeenCalledTimes(1);
    expect(cache.peek('k')).toBe('data:a');
  });

  it('evicts the least recently used entry', async () => {
    const cache = createThumbCache(2);
    await cache.get('a', () => 'A');
    await cache.get('b', () => 'B');
    cache.peek('a');
    await cache.get('c', () => 'C');
    expect(cache.peek('b')).toBeNull();
    expect(cache.peek('a')).toBe('A');
    expect(cache.size).toBe(2);
  });

  it('does not cache failures or empty results', async () => {
    const cache = createThumbCache();
    await expect(cache.get('x', () => Promise.reject(new Error('boom')))).rejects.toThrow('boom');
    expect(await cache.get('x', () => null)).toBeNull();
    expect(await cache.get('x', () => 'ok')).toBe('ok');
  });
});

describe('helpers', () => {
  it('encodes SVG markup as a data URL', () => {
    const url = svgToDataUrl('<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>');
    expect(url.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
    expect(url).not.toContain('<');
  });
  it('builds a stable colour key', () => {
    expect(colorsKey({ ink: '#000', primary: '#fff' })).toBe('#fff,,,#000');
    expect(colorsKey(null)).toBe('');
  });
});
