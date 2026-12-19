/*
 * What is under a point on the canvas: a Transformer handle, a placed motif
 * (Konva hit graph), a border band or a region (engine hit tests in garment
 * units), or nothing.
 */
import { hitTestBorder, hitTestRegion } from '@/engine/garment';
import { ARTBOARD } from '@/constants';
import { MOTIF_NODE_NAME } from './nodeNames.js';

/** @typedef {{ type: 'transformer' } | { type: 'motif', id: string } | { type: 'border', id: string } | { type: 'region', id: string } | { type: 'none' }} CanvasHit */

const isTransformerPart = (shape) => {
  for (let node = shape; node; node = node.getParent?.()) {
    if (node.getClassName?.() === 'Transformer') return true;
  }
  return false;
};

/**
 * Motif id for a Konva shape inside a motif node, or null.
 * @param {object|null} shape
 */
export function motifIdOfShape(shape) {
  for (let node = shape; node; node = node.getParent?.()) {
    if (node.name?.() === MOTIF_NODE_NAME) return node.id();
  }
  return null;
}

/**
 * Hit test at a container point.
 * @param {{ stage: object, point: {x:number,y:number}, garmentPoint: {x:number,y:number},
 *           garment: object|null, view: 'front'|'back', project: object|null, motifsOnly?: boolean }} input
 * @returns {CanvasHit}
 */
export function hitTestCanvas({ stage, point, garmentPoint, garment, view, project, motifsOnly = false }) {
  const shape = stage?.getIntersection(point) ?? null;
  if (shape) {
    if (isTransformerPart(shape)) return { type: 'transformer' };
    const id = motifIdOfShape(shape);
    if (id) return { type: 'motif', id };
  }
  if (motifsOnly || !garment || !project) return { type: 'none' };
  const { x, y } = garmentPoint;
  if (x < 0 || y < 0 || x > ARTBOARD.width || y > ARTBOARD.height) return { type: 'none' };
  const border = hitTestBorder(garment, view, project, x, y);
  if (border) return { type: 'border', id: border };
  const region = hitTestRegion(garment, view, x, y, { project });
  if (region) return { type: 'region', id: region };
  return { type: 'none' };
}

/** True when two hits point at the same thing. */
export function sameHit(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.type === b.type && a.id === b.id;
}

/** Editor selection / hover value for a hit (transformer handles count as nothing). */
export function hitToTarget(hit, ids) {
  switch (hit?.type) {
    case 'motif':
      return { type: 'motifs', ids: ids ?? [hit.id] };
    case 'border':
      return { type: 'border', id: hit.id };
    case 'region':
      return { type: 'region', id: hit.id };
    default:
      return { type: 'none' };
  }
}
