import { useRef } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '../internal/testing.jsx';
import { useAnchoredPosition } from './useAnchoredPosition.js';

afterEach(cleanup);

const NO_ANCHOR = { current: null };

function Floating({ anchorRef, onResult }) {
  const floatingRef = useRef(null);
  const result = useAnchoredPosition({ open: true, anchorRef, floatingRef, side: 'bottom', align: 'start' });
  onResult(result);
  return <div ref={floatingRef} style={result.style} />;
}

function renderFloating(anchorRef) {
  let latest = null;
  const { container } = render(<Floating anchorRef={anchorRef} onResult={(result) => (latest = result)} />);
  return { latest, element: container.firstElementChild };
}

describe('useAnchoredPosition', () => {
  it('hides an unmeasured element with an empty clip, never with visibility (it must stay focusable)', () => {
    const { latest, element } = renderFloating(NO_ANCHOR);
    expect(latest.isPositioned).toBe(false);
    expect(latest.style.visibility).toBeUndefined();
    expect(latest.style.clipPath).toBe('inset(50%)');
    expect(element.style.visibility).toBe('');
  });

  it('removes the clip and places the element once the anchor is measured', () => {
    const anchor = { getBoundingClientRect: () => ({ left: 40, top: 30, width: 100, height: 20 }) };
    const { latest, element } = renderFloating({ current: anchor });
    expect(latest.isPositioned).toBe(true);
    expect(latest.style.clipPath).toBeUndefined();
    expect(element.style.clipPath).toBe('');
    expect(element.style.top).toBe('56px');
    expect(element.style.left).toBe('40px');
  });
});
