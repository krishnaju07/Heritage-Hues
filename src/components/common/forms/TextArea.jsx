import { useCallback, useLayoutEffect, useRef } from 'react';
import { cx } from '../internal/cx.js';
import { useMergedRefs } from '../internal/refs.js';
import { Field, useFieldControl } from './Field.jsx';
import { INPUT_CLASSES } from './inputStyles.js';

/**
 * Multi-line text that grows with its content between `minRows` and
 * `maxRows`, then scrolls. Same Field behaviour and pass-through props as
 * TextField (`onChange(event)` plus `onValueChange(value)`).
 *
 * @param {object} props
 * @param {import('react').ReactNode} [props.label]
 * @param {import('react').ReactNode} [props.description]
 * @param {import('react').ReactNode} [props.error]
 * @param {boolean} [props.labelHidden]
 * @param {number} [props.minRows=3]
 * @param {number} [props.maxRows=10]
 * @param {boolean} [props.autoGrow=true]
 * @param {(value: string) => void} [props.onValueChange]
 * @param {import('react').Ref<HTMLTextAreaElement>} [props.ref]
 */
export function TextArea({ label, description, error, labelHidden, required, ...rest }) {
  if (label === undefined || label === null) return <TextAreaControl required={required} {...rest} />;
  return (
    <Field label={label} description={description} error={error} labelHidden={labelHidden} required={required} id={rest.id} disabled={rest.disabled}>
      <TextAreaControl required={required} {...rest} />
    </Field>
  );
}

function TextAreaControl({ minRows = 3, maxRows = 10, autoGrow = true, className, onChange, onValueChange, ref, value, ...rest }) {
  const control = useFieldControl(rest);
  const localRef = useRef(null);
  const mergedRef = useMergedRefs(localRef, ref);

  const resize = useCallback(() => {
    const element = localRef.current;
    if (!element || !autoGrow) return;
    const style = window.getComputedStyle(element);
    const px = (name) => parseFloat(style[name]) || 0;
    const lineHeight = px('lineHeight') || 22;
    const padding = px('paddingTop') + px('paddingBottom');
    const borders = px('borderTopWidth') + px('borderBottomWidth');
    // border-box sizing: scrollHeight covers content + padding, not borders.
    const min = lineHeight * minRows + padding + borders;
    const max = lineHeight * maxRows + padding + borders;
    element.style.height = 'auto';
    const needed = element.scrollHeight + borders;
    element.style.height = `${Math.min(Math.max(needed, min), max)}px`;
    element.style.overflowY = needed > max ? 'auto' : 'hidden';
  }, [autoGrow, maxRows, minRows]);

  useLayoutEffect(() => {
    resize();
  }, [resize, value]);

  return (
    <textarea
      ref={mergedRef}
      rows={minRows}
      value={value}
      {...rest}
      {...control}
      onChange={(event) => {
        onChange?.(event);
        onValueChange?.(event.target.value);
        if (value === undefined) resize();
      }}
      className={cx(INPUT_CLASSES, 'resize-none py-2 leading-relaxed scrollbar-thin', !autoGrow && 'resize-y', className)}
    />
  );
}
