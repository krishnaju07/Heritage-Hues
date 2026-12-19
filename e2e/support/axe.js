import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

const BLOCKING_IMPACTS = new Set(['serious', 'critical']);

function describeViolation(violation) {
  const targets = violation.nodes
    .slice(0, 3)
    .map((node) => node.target.join(' '))
    .join(' | ');
  return `[${violation.impact}] ${violation.id}: ${violation.help} → ${targets}`;
}

/**
 * Run axe (WCAG 2.1 A/AA) on the current page and fail on serious or critical
 * violations. Decorative grain and the custom cursor are excluded.
 * @param {import('@playwright/test').Page} page
 */
export async function expectNoBlockingA11yViolations(page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .exclude('.grain-overlay')
    .analyze();
  const blocking = results.violations.filter((v) => BLOCKING_IMPACTS.has(v.impact));
  expect(blocking.map(describeViolation), 'serious/critical accessibility violations').toEqual([]);
}
