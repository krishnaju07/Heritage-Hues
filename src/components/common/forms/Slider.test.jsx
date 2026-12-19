import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, press, release, render, typeInto } from '../internal/testing.jsx';
import { Slider } from './Slider.jsx';
import { NumberField } from './NumberField.jsx';
import { AngleDial } from './AngleDial.jsx';

afterEach(cleanup);

function Harness({ initial = 72, spy = {}, ...props }) {
  const [value, setValue] = useState(initial);
  return (
    <Slider
      label="Motif scale"
      value={value}
      min={12}
      max={600}
      step={1}
      unit="px"
      onChange={(next) => {
        spy.onChange?.(next);
        setValue(next);
      }}
      onChangeStart={spy.onChangeStart}
      onChangeEnd={spy.onChangeEnd}
      {...props}
    />
  );
}

const thumbOf = (container) => container.querySelector('[role=slider]');

describe('Slider', () => {
  it('exposes slider semantics with a readable value', () => {
    const { container } = render(<Harness />);
    const thumb = thumbOf(container);
    expect(thumb.getAttribute('aria-valuenow')).toBe('72');
    expect(thumb.getAttribute('aria-valuemin')).toBe('12');
    expect(thumb.getAttribute('aria-valuemax')).toBe('600');
    expect(thumb.getAttribute('aria-valuetext')).toBe('72 px');
    expect(document.getElementById(thumb.getAttribute('aria-labelledby')).textContent).toBe('Motif scale');
  });

  it('steps with arrows, Shift+arrows, PageUp/PageDown and Home/End', () => {
    const { container } = render(<Harness />);
    const thumb = thumbOf(container);
    press(thumb, 'ArrowRight');
    expect(thumb.getAttribute('aria-valuenow')).toBe('73');
    press(thumb, 'ArrowUp', { shiftKey: true });
    expect(thumb.getAttribute('aria-valuenow')).toBe('83');
    press(thumb, 'PageDown');
    expect(thumb.getAttribute('aria-valuenow')).toBe('73');
    press(thumb, 'ArrowLeft');
    expect(thumb.getAttribute('aria-valuenow')).toBe('72');
    press(thumb, 'End');
    expect(thumb.getAttribute('aria-valuenow')).toBe('600');
    press(thumb, 'ArrowRight');
    expect(thumb.getAttribute('aria-valuenow')).toBe('600');
    press(thumb, 'Home');
    expect(thumb.getAttribute('aria-valuenow')).toBe('12');
  });

  it('reports one gesture for a held key (start, changes, end on key up)', () => {
    const spy = { onChange: vi.fn(), onChangeStart: vi.fn(), onChangeEnd: vi.fn() };
    const { container } = render(<Harness spy={spy} />);
    const thumb = thumbOf(container);
    press(thumb, 'ArrowRight');
    press(thumb, 'ArrowRight', { repeat: true });
    press(thumb, 'ArrowRight', { repeat: true });
    expect(spy.onChangeStart).toHaveBeenCalledTimes(1);
    expect(spy.onChange.mock.calls.map(([v]) => v)).toEqual([73, 74, 75]);
    expect(spy.onChangeEnd).not.toHaveBeenCalled();
    release(thumb, 'ArrowRight');
    expect(spy.onChangeEnd).toHaveBeenCalledTimes(1);
    expect(spy.onChangeEnd).toHaveBeenCalledWith(75);
  });

  it('commits typed values clamped and snapped, as one gesture', () => {
    const spy = { onChange: vi.fn(), onChangeStart: vi.fn(), onChangeEnd: vi.fn() };
    const { container } = render(<Harness spy={spy} />);
    const input = container.querySelector('input');
    typeInto(input, '1000');
    press(input, 'Enter');
    expect(thumbOf(container).getAttribute('aria-valuenow')).toBe('600');
    expect(spy.onChangeStart).toHaveBeenCalledTimes(1);
    expect(spy.onChangeEnd).toHaveBeenCalledTimes(1);
    typeInto(input, '72*2');
    press(input, 'Enter');
    expect(thumbOf(container).getAttribute('aria-valuenow')).toBe('144');
    typeInto(input, 'nonsense');
    press(input, 'Enter');
    expect(thumbOf(container).getAttribute('aria-valuenow')).toBe('144');
  });

  it('uses format and parse for display units such as percent', () => {
    const { container } = render(
      <Harness initial={0.45} min={0} max={1} step={0.01} unit="%" format={(v) => String(Math.round(v * 100))} parse={(t) => Number(t) / 100} />,
    );
    const input = container.querySelector('input');
    expect(input.value).toBe('45');
    expect(thumbOf(container).getAttribute('aria-valuetext')).toBe('45 %');
    typeInto(input, '80');
    press(input, 'Enter');
    expect(thumbOf(container).getAttribute('aria-valuenow')).toBe('0.8');
  });

  it('ignores input while disabled', () => {
    const spy = { onChange: vi.fn() };
    const { container } = render(<Harness spy={spy} disabled />);
    press(thumbOf(container), 'ArrowRight');
    expect(spy.onChange).not.toHaveBeenCalled();
    expect(thumbOf(container).getAttribute('tabindex')).toBe('-1');
  });
});

describe('NumberField', () => {
  it('steps with arrows and clamps typed values', () => {
    function Box() {
      const [w, setW] = useState(160);
      return <NumberField label="W" aria-label="Width" value={w} min={8} max={1200} onChange={setW} unit="px" />;
    }
    const { container } = render(<Box />);
    const input = container.querySelector('input');
    expect(input.getAttribute('role')).toBe('spinbutton');
    press(input, 'ArrowUp');
    expect(input.value).toBe('161');
    press(input, 'ArrowDown', { shiftKey: true });
    expect(input.value).toBe('151');
    typeInto(input, '-40');
    press(input, 'Enter');
    expect(input.value).toBe('8');
    typeInto(input, '99');
    press(input, 'Escape');
    expect(input.value).toBe('8');
  });
});

describe('AngleDial', () => {
  it('wraps a full turn and snaps with Shift', () => {
    function Dial() {
      const [angle, setAngle] = useState(175);
      return <AngleDial label="Rotation" value={angle} onChange={setAngle} />;
    }
    const { container } = render(<Dial />);
    const dial = container.querySelector('[role=slider]');
    press(dial, 'ArrowRight', { shiftKey: true });
    expect(dial.getAttribute('aria-valuenow')).toBe('-170');
    press(dial, 'ArrowLeft');
    expect(dial.getAttribute('aria-valuenow')).toBe('-171');
    expect(dial.getAttribute('aria-valuetext')).toBe('-171 degrees');
  });

  it('clamps partial ranges', () => {
    function Dial() {
      const [angle, setAngle] = useState(85);
      return <AngleDial label="Pattern angle" value={angle} min={-90} max={90} onChange={setAngle} />;
    }
    const { container } = render(<Dial />);
    const dial = container.querySelector('[role=slider]');
    press(dial, 'PageUp');
    expect(dial.getAttribute('aria-valuenow')).toBe('90');
  });
});
