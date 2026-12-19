import { BrandMark } from '@/components/brand';
import { clsx as cn } from 'clsx';

/*
 * Illustrated keepsake formats for the Home "Keep it" section. Paper formats are drawn to
 * scale from their trim size; screen formats as they would sit on a phone (about 71 mm wide).
 * The scale is the CSS variable --keepsake-mm (px per millimetre) set by the parent.
 */

const PHONE_WIDTH_MM = 71.5;

/**
 * Physical size in millimetres used for the drawing.
 * @param {object} format KeepsakeFormat
 */
export function illustrationSizeMm(format) {
  if (format.widthMm && format.heightMm) return { w: format.widthMm, h: format.heightMm };
  const aspect = format.digital.height / format.digital.width;
  const w = format.id === 'wallpaper' ? PHONE_WIDTH_MM : PHONE_WIDTH_MM * 0.92;
  return { w, h: w * aspect };
}

const mm = (value) => `calc(${value.toFixed(1)} * var(--keepsake-mm))`;

function Print({ image, className }) {
  return (
    <img
      src={image.src}
      width={image.width}
      height={image.height}
      alt=""
      loading="lazy"
      decoding="async"
      className={cn('absolute inset-0 size-full object-cover', className)}
    />
  );
}

function Mark({ className }) {
  return (
    <span className={cn('absolute rounded-xs bg-surface/90 p-0.5 leading-none', className)}>
      <BrandMark size={10} />
    </span>
  );
}

/**
 * One keepsake drawn as a small object: bookmark with tassel hole, postcard with stamp,
 * framed mini print, magnet, phone wallpaper and social post.
 *
 * @param {{ format: object, image: { src: string, width: number, height: number } }} props
 */
export function KeepsakeShape({ format, image }) {
  const { w, h } = illustrationSizeMm(format);
  const box = { width: mm(w), height: mm(h) };

  switch (format.id) {
    case 'bookmark':
      return (
        <div className="relative" style={box}>
          <span
            aria-hidden="true"
            className="absolute -top-5 left-1/2 h-6 w-px -translate-x-1/2 bg-accent"
          />
          <div className="relative size-full overflow-hidden rounded-xs shadow-panel">
            <Print image={image} />
            <span className="absolute left-1/2 top-2 size-2.5 -translate-x-1/2 rounded-full border-2 border-surface bg-app" />
            <Mark className="bottom-1.5 left-1/2 -translate-x-1/2" />
          </div>
        </div>
      );
    case 'postcard':
      return (
        <div
          className="relative -rotate-3 overflow-hidden rounded-xs bg-raised shadow-panel"
          style={box}
        >
          <div className="absolute inset-y-0 left-0 w-3/5 overflow-hidden">
            <Print image={image} />
          </div>
          <div className="absolute inset-y-0 right-0 flex w-2/5 flex-col gap-1.5 p-2.5">
            <span className="ml-auto h-5 w-4 rounded-xs border border-dashed border-accent" />
            <span className="mt-auto h-px w-full bg-line-strong" />
            <span className="h-px w-full bg-line-strong" />
            <span className="h-px w-4/5 bg-line-strong" />
          </div>
          <Mark className="bottom-1.5 left-1.5" />
        </div>
      );
    case 'mini-print':
      return (
        <div className="relative bg-ink p-1.5 shadow-float" style={box}>
          <div className="relative size-full bg-raised p-2.5">
            <div className="relative size-full overflow-hidden">
              <Print image={image} />
            </div>
          </div>
        </div>
      );
    case 'magnet':
      return (
        <div className="relative rotate-3 overflow-hidden rounded-md shadow-float" style={box}>
          <Print image={image} />
          <Mark className="bottom-1 right-1" />
        </div>
      );
    case 'wallpaper':
      return (
        <div className="relative rounded-xl border-4 border-ink bg-ink shadow-panel" style={box}>
          <div className="relative flex size-full flex-col overflow-hidden rounded-lg bg-ink">
            <span
              aria-hidden="true"
              className="type-serif pb-3 pt-4 text-center text-heading text-ink-inverse"
            >
              9:41
            </span>
            <div className="relative flex-1">
              <Print image={image} />
            </div>
          </div>
        </div>
      );
    default:
      return (
        <div
          className="relative flex flex-col overflow-hidden rounded-sm bg-raised shadow-panel"
          style={box}
        >
          <div className="flex items-center gap-1.5 px-2 py-1.5">
            <span className="size-3 rounded-full bg-primary" />
            <span className="h-1 w-8 rounded-full bg-line-strong" />
          </div>
          <div className="relative flex-1 overflow-hidden">
            <Print image={image} />
            <Mark className="bottom-1 right-1" />
          </div>
          <div className="flex gap-1.5 px-2 py-1.5">
            <span className="h-1 w-3 rounded-full bg-line-strong" />
            <span className="h-1 w-3 rounded-full bg-line-strong" />
          </div>
        </div>
      );
  }
}
