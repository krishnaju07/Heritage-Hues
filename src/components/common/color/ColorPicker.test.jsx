import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, click, press, render, typeInto } from '../internal/testing.jsx';
import { ColorPicker } from './ColorPicker.jsx';
import { RECENT_COLORS_KEY } from './useRecentColors.js';

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

function Harness({ initial = '#c8234a', onChange = () => {}, ...props }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <output data-testid="value">{String(value)}</output>
      <ColorPicker
        value={value}
        onChange={(next) => {
          onChange(next);
          setValue(next);
        }}
        {...props}
      />
    </>
  );
}

const hexInput = (container) => container.querySelector('input[aria-label="Hex colour"]');
const valueOf = (container) => container.querySelector('[data-testid=value]').textContent;

describe('ColorPicker', () => {
  it('accepts 3 and 6 digit hex and remembers committed colours', () => {
    const { container } = render(<Harness />);
    const input = hexInput(container);
    expect(input.value).toBe('C8234A');
    typeInto(input, 'abc');
    press(input, 'Enter');
    expect(valueOf(container)).toBe('#aabbcc');
    expect(JSON.parse(window.localStorage.getItem(RECENT_COLORS_KEY))).toEqual(['#aabbcc']);
    expect(container.querySelector('[role=group][aria-label=Recent]')).not.toBeNull();
  });

  it('rejects invalid hex with an announced message and keeps the value', () => {
    const onChange = vi.fn();
    const { container } = render(<Harness onChange={onChange} />);
    const input = hexInput(container);
    typeInto(input, '12');
    press(input, 'Enter');
    expect(onChange).not.toHaveBeenCalled();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    const message = document.getElementById(input.getAttribute('aria-describedby'));
    expect(message.getAttribute('role')).toBe('alert');
    expect(message.textContent).toMatch(/hex digits/);
    press(input, 'Escape');
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(input.value).toBe('C8234A');
  });

  it('picks swatches and the "no colour" option', () => {
    const { container } = render(<Harness swatches={['#3d5c9e', '#e9b84f']} allowNone />);
    click(container.querySelector('button[aria-label="#3D5C9E"]'));
    expect(valueOf(container)).toBe('#3d5c9e');
    expect(container.querySelector('button[aria-label="#3D5C9E"]').getAttribute('aria-pressed')).toBe('true');
    click(container.querySelector('button[aria-label="No colour"]'));
    expect(valueOf(container)).toBe('null');
  });

  it('changes brightness from the keyboard on the saturation plane', () => {
    const onChange = vi.fn();
    const { container } = render(<Harness initial="#808080" onChange={onChange} />);
    const plane = container.querySelector('[aria-label="Saturation and brightness"]');
    press(plane, 'ArrowUp', { shiftKey: true });
    expect(onChange).toHaveBeenCalledTimes(1);
    const [next] = onChange.mock.calls[0];
    // Still neutral grey (saturation 0), ten per cent brighter.
    expect(next).toMatch(/^#([0-9a-f]{2})\1\1$/);
    expect(Number.parseInt(next.slice(1, 3), 16)).toBeGreaterThanOrEqual(153);
  });
});
