/*
 * Recording 2D context for engine tests (jsdom has no canvas). Tracks the
 * transform stack like a real context so drawing positions can be asserted.
 */
import { multiply } from '../geometry/matrix.js';

const STATE_KEYS = [
  'globalAlpha',
  'globalCompositeOperation',
  'fillStyle',
  'strokeStyle',
  'lineWidth',
  'lineJoin',
  'lineCap',
  'imageSmoothingEnabled',
  'imageSmoothingQuality',
];

export class MockContext {
  constructor(canvas) {
    this.canvas = canvas;
    this.calls = [];
    this.matrix = [1, 0, 0, 1, 0, 0];
    this.stack = [];
    this.globalAlpha = 1;
    this.globalCompositeOperation = 'source-over';
    this.fillStyle = '#000000';
    this.strokeStyle = '#000000';
    this.lineWidth = 1;
    this.lineJoin = 'miter';
    this.lineCap = 'butt';
    this.imageSmoothingEnabled = true;
    this.imageSmoothingQuality = 'low';
  }

  record(name, ...args) {
    this.calls.push({
      name,
      args,
      matrix: [...this.matrix],
      alpha: this.globalAlpha,
      op: this.globalCompositeOperation,
      style: name === 'stroke' ? this.strokeStyle : this.fillStyle,
      lineWidth: this.lineWidth,
    });
  }

  save() {
    this.stack.push({ matrix: [...this.matrix], ...Object.fromEntries(STATE_KEYS.map((k) => [k, this[k]])) });
    this.record('save');
  }

  restore() {
    const state = this.stack.pop();
    if (state) {
      const { matrix, ...rest } = state;
      this.matrix = matrix;
      Object.assign(this, rest);
    }
    this.record('restore');
  }

  setTransform(a, b, c, d, e, f) {
    this.matrix = typeof a === 'object' ? [a.a, a.b, a.c, a.d, a.e, a.f] : [a, b, c, d, e, f];
  }

  getTransform() {
    const [a, b, c, d, e, f] = this.matrix;
    return { a, b, c, d, e, f };
  }

  transform(a, b, c, d, e, f) {
    this.matrix = multiply(this.matrix, [a, b, c, d, e, f]);
  }

  translate(x, y) {
    this.transform(1, 0, 0, 1, x, y);
  }

  rotate(r) {
    this.transform(Math.cos(r), Math.sin(r), -Math.sin(r), Math.cos(r), 0, 0);
  }

  scale(x, y) {
    this.transform(x, 0, 0, y, 0, 0);
  }

  createPattern(image, repetition) {
    const pattern = { image, repetition, transform: null, setTransform: (m) => (pattern.transform = m) };
    this.record('createPattern', image, repetition);
    return pattern;
  }

  createImageData(width, height) {
    return { width, height, data: new Uint8ClampedArray(width * height * 4) };
  }

  getImageData(x, y, width, height) {
    this.record('getImageData', x, y, width, height);
    return this.createImageData(width, height);
  }
}

for (const name of [
  'drawImage',
  'fillRect',
  'clearRect',
  'beginPath',
  'moveTo',
  'lineTo',
  'closePath',
  'fill',
  'stroke',
  'clip',
  'putImageData',
]) {
  MockContext.prototype[name] = function recordCall(...args) {
    this.record(name, ...args);
  };
}

/** A canvas stand-in with a single recording context. */
export function createMockCanvas(width = 1, height = 1) {
  const canvas = { width, height, context: null };
  canvas.getContext = () => {
    canvas.context ??= new MockContext(canvas);
    return canvas.context;
  };
  return canvas;
}

/** Image stand-in for drawImage. */
export function createMockImage(width = 100, height = 100) {
  return { width, height };
}

/** Calls of one kind recorded by a context. */
export function callsOf(ctx, name) {
  return ctx.calls.filter((c) => c.name === name);
}

/** Where the centre of a drawImage(-w/2, -h/2, w, h) call lands, in the context's base units. */
export function drawCentre(call) {
  const [a, b, c, d, e, f] = call.matrix;
  const [, x, y, w, h] = call.args;
  const cx = x + w / 2;
  const cy = y + h / 2;
  return [a * cx + c * cy + e, b * cx + d * cy + f];
}
