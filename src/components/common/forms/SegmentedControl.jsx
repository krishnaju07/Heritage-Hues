import { useId, useRef } from 'react';
import { motion } from 'framer-motion';
import { cx } from '../internal/cx.js';
import { renderIcon } from '../internal/renderIcon.jsx';
import { useReducedMotionSafe } from '../motion/useReducedMotionSafe.js';
import { Tooltip } from '../overlays/Tooltip.jsx';
import { useFieldContext } from './Field.jsx';

const STEP_KEYS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * Small set of mutually exclusive options (radio group semantics): arrows
 * move and select, Home/End jump, one tab stop. The selected segment is
 * marked by a sliding raised indicator.
 *
 * @param {object} props
 * @param {Array<{ value: string | number, label: string, icon?: import('react').ElementType, iconOnly?: boolean, disabled?: boolean }>} props.options
 * @param {string | number} props.value
 * @param {(value: string | number) => void} props.onChange
 * @param {string} [props.label]   accessible name (inside a Field the field label is used)
 * @param {'sm' | 'md'} [props.size='sm']
 * @param {boolean} [props.disabled]
 * @param {boolean} [props.fullWidth]  segments share the full width
 */
export function SegmentedControl({ options, value, onChange, label, size = 'sm', disabled = false, fullWidth = false, className }) {
  const groupId = useId();
  const field = useFieldContext();
  const buttonsRef = useRef([]);
  const { transition } = useReducedMotionSafe();
  const selectedIndex = options.findIndex((option) => Object.is(option.value, value));
  const firstEnabled = options.findIndex((option) => !option.disabled);
  const tabStop = selectedIndex >= 0 && !options[selectedIndex].disabled ? selectedIndex : firstEnabled;

  const select = (index) => {
    const option = options[index];
    if (!option || option.disabled || disabled) return;
    if (!Object.is(option.value, value)) onChange?.(option.value);
    buttonsRef.current[index]?.focus();
  };

  const onKeyDown = (event) => {
    const count = options.length;
    if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const ordered = event.key === 'Home' ? options.map((_, i) => i) : options.map((_, i) => count - 1 - i);
      const target = ordered.find((i) => !options[i].disabled);
      if (target !== undefined) select(target);
      return;
    }
    const direction = STEP_KEYS[event.key];
    if (!direction) return;
    event.preventDefault();
    const from = Math.max(0, selectedIndex);
    for (let step = 1; step <= count; step += 1) {
      const index = (from + direction * step + count * count) % count;
      if (!options[index].disabled) {
        select(index);
        return;
      }
    }
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      aria-labelledby={label ? undefined : field?.labelId}
      aria-describedby={field ? [field.descriptionId, field.errorId].filter(Boolean).join(' ') || undefined : undefined}
      aria-disabled={disabled || undefined}
      onKeyDown={onKeyDown}
      className={cx(
        'relative isolate inline-flex rounded-sm border border-line bg-sunken p-0.5',
        fullWidth ? 'flex w-full' : 'w-fit',
        disabled && 'opacity-50',
        className,
      )}
    >
      {options.map((option, index) => {
        const checked = index === selectedIndex;
        const button = (
          <button
            key={String(option.value)}
            ref={(node) => {
              buttonsRef.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={option.iconOnly ? option.label : undefined}
            tabIndex={index === tabStop ? 0 : -1}
            disabled={disabled || option.disabled}
            onClick={() => select(index)}
            className={cx(
              'relative flex min-w-8 items-center justify-center gap-1.5 rounded-xs px-2.5 font-medium whitespace-nowrap text-ink-muted',
              'transition-colors duration-150 hover:text-ink aria-checked:text-ink disabled:cursor-not-allowed disabled:hover:text-ink-muted',
              // A disabled group is already dimmed as a whole.
              option.disabled && !disabled && 'opacity-50',
              size === 'md' ? 'h-8 text-body' : 'h-[1.625rem] text-label',
              'pointer-coarse:h-11 pointer-coarse:min-w-11',
              fullWidth && 'flex-1',
              option.iconOnly && 'px-0',
            )}
          >
            {checked ? (
              <motion.span
                layoutId={`${groupId}-indicator`}
                transition={transition('base')}
                className="absolute inset-0 -z-10 rounded-xs bg-raised shadow-hairline ring-1 ring-line"
                aria-hidden="true"
              />
            ) : null}
            {renderIcon(option.icon, { size: 15 })}
            {option.iconOnly ? null : <span>{option.label}</span>}
          </button>
        );
        return option.iconOnly ? (
          <Tooltip key={String(option.value)} content={option.label} describe={false}>
            {button}
          </Tooltip>
        ) : (
          button
        );
      })}
    </div>
  );
}
