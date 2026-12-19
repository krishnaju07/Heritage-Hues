import { describe, expect, it } from 'vitest';
import { FABRIC_DEFAULT } from '@/constants';
import { TEXTURES, TEXTURE_IDS, getTexture } from '@/assets/textures';

const IDS = ['silk', 'cotton', 'linen', 'khadi', 'wool', 'velvet', 'chanderi', 'brocade', 'denim', 'organza'];
const WEAVES = ['plain', 'twill', 'satin', 'basket', 'pile', 'sheer', 'jacquard', 'denim'];
const unit = (v) => {
  expect(v).toBeGreaterThanOrEqual(0);
  expect(v).toBeLessThanOrEqual(1);
};

describe('fabric textures', () => {
  it('define exactly the contract ids, including the default fabric', () => {
    expect([...TEXTURE_IDS].sort()).toEqual([...IDS].sort());
    expect(getTexture(FABRIC_DEFAULT.textureId)).not.toBeNull();
    expect(getTexture('lycra')).toBeNull();
  });

  describe.each(TEXTURES.map((t) => [t.id, t]))('%s', (id, texture) => {
    it('has a name, description and params matching TextureParams', () => {
      expect(Object.keys(texture).sort()).toEqual(['description', 'id', 'name', 'params']);
      expect(texture.description.length).toBeGreaterThan(20);
      const p = texture.params;
      const keys = ['contrast', 'noise', 'pitch', 'sheen', 'sheer', 'slub', 'weave'];
      expect(Object.keys(p).filter((k) => k !== 'figureScale').sort()).toEqual(keys);
      expect(WEAVES).toContain(p.weave);
      expect(p.pitch).toBeGreaterThanOrEqual(1.5);
      expect(p.pitch).toBeLessThanOrEqual(8);
      [p.slub, p.noise, p.contrast, p.sheen.strength, p.sheen.width].forEach(unit);
      expect(Object.keys(p.sheen).sort()).toEqual(['angle', 'strength', 'width']);
      expect(Number.isFinite(p.sheen.angle)).toBe(true);
      expect(typeof p.sheer).toBe('boolean');
      if ('figureScale' in p) expect(p.figureScale).toBeGreaterThan(0);
    });
  });

  it('marks the gauzy fabrics sheer and gives brocade a figure', () => {
    expect(getTexture('chanderi').params.sheer).toBe(true);
    expect(getTexture('organza').params.sheer).toBe(true);
    expect(getTexture('cotton').params.sheer).toBe(false);
    expect(getTexture('brocade').params.figureScale).toBeGreaterThan(0);
  });
});
