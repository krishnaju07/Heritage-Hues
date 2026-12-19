/*
 * Test fixture (not shipped): a recording canvas for jsdom, which has no 2D
 * canvas. Every context call lands in `ctx.calls` with the composite
 * operation and alpha in force, and pixel reads return a real buffer so
 * readback code paths run. Install with `installMockCanvas()`.
 */
import { setCanvasFactory } from '@/engine/canvas.js';

let nextId = 1;

class MockPath2D {
  constructor(d = '') {
    this.d = typeof d === 'string' ? d : '';
    this.parts = [];
  }
  addPath(path) {
    this.parts.push(path);
  }
  rect(x, y, w, h) {
    this.parts.push({ rect: [x, y, w, h] });
  }
}

class MockContext {
  constructor(canvas) {
    this.canvas = canvas;
    this.calls = [];
    this.stack = [];
    this.globalAlpha = 1;
    this.globalCompositeOperation = 'source-over';
    this.fillStyle = '#000000';
    this.strokeStyle = '#000000';
    this.lineWidth = 1;
    this.shadowBlur = 0;
    this.shadowColor = 'transparent';
    this.shadowOffsetX = 0;
    this.shadowOffsetY = 0;
    this.matrix = [1, 0, 0, 1, 0, 0];
    this.pixels = null;
  }

  record(name, args = []) {
    this.calls.push({ name, args, op: this.globalCompositeOperation, alpha: this.globalAlpha, matrix: [...this.matrix] });
  }

  save() {
    this.stack.push({ op: this.globalCompositeOperation, alpha: this.globalAlpha, matrix: [...this.matrix] });
  }
  restore() {
    const state = this.stack.pop();
    if (state) {
      this.globalCompositeOperation = state.op;
      this.globalAlpha = state.alpha;
      this.matrix = state.matrix;
    }
  }
  setTransform(a, b, c, d, e, f) {
    this.matrix = [a, b, c, d, e, f];
  }
  getTransform() {
    const [a, b, c, d, e, f] = this.matrix;
    return { a, b, c, d, e, f };
  }
  translate(x, y) {
    this.matrix = [this.matrix[0], this.matrix[1], this.matrix[2], this.matrix[3], this.matrix[4] + x * this.matrix[0], this.matrix[5] + y * this.matrix[3]];
  }
  rotate() {}
  scale(x, y) {
    this.matrix = [this.matrix[0] * x, this.matrix[1], this.matrix[2], this.matrix[3] * y, this.matrix[4], this.matrix[5]];
  }
  setLineDash() {}

  buffer() {
    if (!this.pixels) this.pixels = new Uint8ClampedArray(this.canvas.width * this.canvas.height * 4);
    return this.pixels;
  }
  createImageData(width, height) {
    return { width, height, data: new Uint8ClampedArray(width * height * 4) };
  }
  getImageData(x, y, width, height) {
    const source = this.buffer();
    const out = this.createImageData(width, height);
    for (let row = 0; row < height; row += 1) {
      const from = ((y + row) * this.canvas.width + x) * 4;
      out.data.set(source.subarray(from, from + width * 4), row * width * 4);
    }
    this.record('getImageData', [x, y, width, height]);
    return out;
  }
  putImageData(image, x, y) {
    const target = this.buffer();
    for (let row = 0; row < image.height; row += 1) {
      target.set(image.data.subarray(row * image.width * 4, (row + 1) * image.width * 4), ((y + row) * this.canvas.width + x) * 4);
    }
    this.record('putImageData', [x, y]);
  }
  createPattern(image, repetition) {
    this.record('createPattern', [image, repetition]);
    return { image, setTransform() {} };
  }
  createLinearGradient() {
    return { stops: [], addColorStop(offset, color) { this.stops.push([offset, color]); } };
  }
  createRadialGradient() {
    return { stops: [], addColorStop(offset, color) { this.stops.push([offset, color]); } };
  }
  measureText(text) {
    return { width: String(text).length * 8 };
  }
}

for (const name of ['fill', 'stroke', 'clip', 'fillRect', 'clearRect', 'strokeRect', 'rect', 'beginPath', 'moveTo', 'lineTo', 'closePath', 'arc', 'fillText']) {
  MockContext.prototype[name] = function record(...args) {
    this.record(name, args);
  };
}
MockContext.prototype.drawImage = function drawImage(image, ...args) {
  this.record('drawImage', [image, ...args]);
};

/** A mock canvas element with a recording 2D context. */
export function createMockCanvas(width, height) {
  const canvas = {
    id: nextId++,
    width: Math.max(1, Math.ceil(width)),
    height: Math.max(1, Math.ceil(height)),
    context: null,
    getContext() {
      this.context ??= new MockContext(this);
      return this.context;
    },
    toBlob(callback, type = 'image/png') {
      const bytes = type === 'image/jpeg' ? new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]) : new Uint8Array([0x89, 0x50, 0x4e, 0x47]);
      callback(new Blob([bytes], { type }));
    },
  };
  return canvas;
}

/**
 * Route engine/canvas.js through mock canvases and give jsdom a Path2D.
 * @returns {{ canvases: object[], restore: () => void }}
 */
export function installMockCanvas() {
  const canvases = [];
  const previousPath2D = globalThis.Path2D;
  globalThis.Path2D = MockPath2D;
  setCanvasFactory((width, height) => {
    const canvas = createMockCanvas(width, height);
    canvases.push(canvas);
    return canvas;
  });
  return {
    canvases,
    restore() {
      setCanvasFactory(null);
      if (previousPath2D) globalThis.Path2D = previousPath2D;
      else delete globalThis.Path2D;
    },
  };
}
