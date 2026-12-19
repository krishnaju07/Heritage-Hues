import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '../internal/testing.jsx';
import { Spinner } from './Spinner.jsx';

afterEach(cleanup);

describe('Spinner', () => {
  it('spins with animate-spin and is not switched off under reduced motion', () => {
    const { container } = render(<Spinner />);
    const classes = container.querySelector('svg').getAttribute('class').split(/\s+/);
    // The global reduced-motion rule exempts .animate-spin, so the spinner
    // still conveys progress; a motion-reduce override would stop it.
    expect(classes).toContain('animate-spin');
    expect(classes.some((name) => name.startsWith('motion-reduce:'))).toBe(false);
  });

  it('announces its label politely when it stands alone', () => {
    const { container } = render(<Spinner label="Rendering the kurta" />);
    const status = container.querySelector('[role=status]');
    expect(status.textContent).toBe('Rendering the kurta');
    expect(container.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  });
});
