import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, click, flush, press, render, typeInto } from '../internal/testing.jsx';
import { Select } from './Select.jsx';

afterEach(cleanup);

const REPEATS = [
  { value: 'grid', label: 'Grid' },
  { value: 'half-drop', label: 'Half-drop' },
  { value: 'brick', label: 'Brick' },
  { value: 'diamond', label: 'Diamond', disabled: true },
  { value: 'mirror', label: 'Mirror' },
  { value: 'scatter', label: 'Random scatter' },
];

function Harness({ onChange = () => {}, ...props }) {
  const [value, setValue] = useState('grid');
  return (
    <Select
      label="Repeat"
      value={value}
      options={REPEATS}
      onChange={(next) => {
        onChange(next);
        setValue(next);
      }}
      {...props}
    />
  );
}

const trigger = (container) => container.querySelector('[role=combobox]');
const listbox = () => document.querySelector('[role=listbox]');
const activeOption = (button) => document.getElementById(button.getAttribute('aria-activedescendant'));

describe('Select', () => {
  it('is a labelled combobox showing the selected label', () => {
    const { container } = render(<Harness />);
    const button = trigger(container);
    expect(button.getAttribute('aria-haspopup')).toBe('listbox');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.getElementById(button.getAttribute('aria-labelledby')).textContent).toBe('Repeat');
    expect(button.textContent).toContain('Grid');
  });

  it('selects by typeahead while closed, like a native select', () => {
    const onChange = vi.fn();
    const { container } = render(<Harness onChange={onChange} />);
    const button = trigger(container);
    press(button, 'b');
    expect(onChange).toHaveBeenLastCalledWith('brick');
    expect(button.textContent).toContain('Brick');
    expect(listbox()).toBeNull();
  });

  it('opens on ArrowDown, skips disabled options and chooses with Enter', async () => {
    const onChange = vi.fn();
    const { container } = render(<Harness onChange={onChange} />);
    const button = trigger(container);
    press(button, 'ArrowDown');
    expect(button.getAttribute('aria-expanded')).toBe('true');
    expect(listbox()).not.toBeNull();
    expect(activeOption(button).textContent).toBe('Grid');
    press(button, 'ArrowDown');
    press(button, 'ArrowDown');
    expect(activeOption(button).textContent).toBe('Brick');
    press(button, 'ArrowDown');
    expect(activeOption(button).textContent).toBe('Mirror');
    press(button, 'Enter');
    expect(onChange).toHaveBeenCalledWith('mirror');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    await flush();
    expect(listbox()).toBeNull();
  });

  it('moves the active option with typeahead while open', () => {
    const { container } = render(<Harness />);
    const button = trigger(container);
    press(button, 'Enter');
    press(button, 'r');
    expect(activeOption(button).textContent).toBe('Random scatter');
    press(button, 'Home');
    expect(activeOption(button).textContent).toBe('Grid');
    press(button, 'End');
    expect(activeOption(button).textContent).toBe('Random scatter');
  });

  it('closes on Escape without changing the value', async () => {
    const onChange = vi.fn();
    const { container } = render(<Harness onChange={onChange} />);
    const button = trigger(container);
    press(button, 'ArrowDown');
    press(button, 'ArrowDown');
    press(button, 'Escape');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(onChange).not.toHaveBeenCalled();
    await flush();
    expect(listbox()).toBeNull();
  });

  it('chooses an option by pointer', () => {
    const onChange = vi.fn();
    const { container } = render(<Harness onChange={onChange} />);
    click(trigger(container));
    const option = [...document.querySelectorAll('[role=option]')].find((node) => node.textContent === 'Half-drop');
    expect(option.getAttribute('aria-selected')).toBe('false');
    click(option);
    expect(onChange).toHaveBeenCalledWith('half-drop');
  });

  it('filters long lists when searchable', async () => {
    const onChange = vi.fn();
    const { container } = render(<Harness onChange={onChange} searchable />);
    click(trigger(container));
    await flush();
    const search = document.querySelector('input[aria-label="Filter options"]');
    expect(document.activeElement).toBe(search);
    typeInto(search, 'scat');
    expect([...document.querySelectorAll('[role=option]')].map((node) => node.textContent)).toEqual(['Random scatter']);
    press(search, 'Enter');
    expect(onChange).toHaveBeenCalledWith('scatter');
    typeInto(search, 'zzz');
  });
});
