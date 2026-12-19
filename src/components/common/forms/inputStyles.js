/*
 * Quiet control surface (docs/DESIGN_SYSTEM.md): sunken fill, hairline border,
 * 32 px desktop / 44 px touch. Focus: the border and a 1 px outline right
 * outside it turn the focus token, a crisp 2 px ring (Cinnamon on ivory,
 * Sandstone on charcoal, both well over 3:1).
 */

/** Focus ring of a field frame whose inner input has keyboard focus. */
export const INPUT_FOCUS_WITHIN =
  'has-[input:focus-visible]:border-focus has-[input:focus-visible]:outline-1 has-[input:focus-visible]:outline-offset-0 has-[input:focus-visible]:outline-focus';

/** Bare <input>/<textarea> look. */
export const INPUT_CLASSES =
  'w-full min-w-0 rounded-sm border border-line bg-sunken px-2.5 text-body text-ink placeholder:text-ink-subtle ' +
  'transition-[border-color,background-color] duration-150 hover:border-line-strong ' +
  'focus-visible:border-focus focus-visible:outline-1 focus-visible:outline-offset-0 focus-visible:outline-focus ' +
  'aria-invalid:border-danger aria-invalid:focus-visible:outline-danger ' +
  'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line read-only:bg-surface';

export const INPUT_HEIGHTS = Object.freeze({
  sm: 'h-8 pointer-coarse:h-11',
  md: 'h-9 pointer-coarse:h-11',
});

/** Wrapper that draws the field when it holds an input plus adornments (icons, buttons). */
export const INPUT_FRAME_CLASSES =
  'group/frame relative flex w-full min-w-0 items-center gap-1.5 rounded-sm border border-line bg-sunken px-2.5 text-ink ' +
  'transition-[border-color,background-color] duration-150 hover:border-line-strong ' +
  `${INPUT_FOCUS_WITHIN} ` +
  'has-[input[aria-invalid=true]]:border-danger has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-50';

/** Inner input inside INPUT_FRAME_CLASSES. */
export const FRAMED_INPUT_CLASSES =
  'h-full w-full min-w-0 flex-1 bg-transparent text-body text-ink outline-none placeholder:text-ink-subtle focus-visible:outline-none disabled:cursor-not-allowed';
