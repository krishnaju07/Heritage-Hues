import { act } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UIProviders } from '@/components/common';
import { cleanup, click, flush, press, render } from '@/components/common/internal/testing.jsx';
import ExperiencePage from './ExperiencePage.jsx';
import { SLIDE_MS } from './lib/slideshowState.js';

const where = { current: null };
function LocationProbe() {
  const location = useLocation();
  where.current = `${location.pathname}${location.search}`;
  return null;
}

function renderAt(url) {
  return render(
    <UIProviders theme="light">
      <MemoryRouter initialEntries={[url]}>
        <LocationProbe />
        <Routes>
          <Route path="/create" element={<ExperiencePage />} />
          <Route path="*" element={<p data-arrived="">arrived</p>} />
        </Routes>
      </MemoryRouter>
    </UIProviders>,
  );
}

const live = () => document.querySelector('p[aria-live]');
const heading = () => document.querySelector('h2');
const carousel = () => document.querySelector('[aria-roledescription="carousel"]');
const buttonNamed = (name) =>
  [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent).trim() === name);
const frameLinks = () => [...document.querySelectorAll('a[data-frame]')];
const QUESTION = 'Want to make something of your own?';

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('ExperiencePage — entry', () => {
  it('opens at the question, with the lockup and the Lookbook link to Home', () => {
    renderAt('/create');
    expect(heading().textContent).toBe(QUESTION);
    expect(document.querySelector('a[href="/"]').textContent).toBe('Lookbook');
    // A page load does not move focus.
    expect(document.activeElement).toBe(document.body);
    expect(document.title).toMatch(/^Make a keepsake — /);
  });

  it('"Keep looking" opens the slideshow; "Make something" comes back to the question', async () => {
    renderAt('/create');
    click(buttonNamed('Keep looking'));
    await flush(30);
    expect(carousel()).not.toBeNull();
    expect(where.current).toBe('/create?step=show');
    expect(document.activeElement.textContent).toBe('Make something');
    click(buttonNamed('Make something'));
    await flush(30);
    expect(heading().textContent).toBe(QUESTION);
    expect(document.activeElement).toBe(heading());
    expect(where.current).toBe('/create');
  });

  it('a look from the lookbook opens the chooser; Escape steps back to the question', async () => {
    renderAt('/create?look=04');
    expect(heading().textContent).toBe('Choose a frame');
    expect(document.body.textContent).toContain('With the print and colours of Look 04 — Crimson Lattice Maxi');
    press(document.body, 'Escape');
    await flush(30);
    expect(heading().textContent).toBe(QUESTION);
    expect(where.current).toBe('/create?look=04&step=ask');
    click(buttonNamed('Yes, let’s make one'));
    await flush(30);
    expect(where.current).toBe('/create?look=04');
  });
});

describe('ExperiencePage — slideshow', () => {
  it('renders a labelled carousel with dots and a caption region', () => {
    renderAt('/create?step=show');
    expect(carousel().getAttribute('aria-label')).toBe('Hues Collection 1 — Where Ajrakh Meets Kalamkari');
    expect(document.querySelectorAll('button[aria-label^="Slide "]').length).toBe(20);
    expect(document.querySelector('button[aria-current="true"]').getAttribute('aria-label')).toMatch(/^Slide 1:/);
    expect(live().textContent).toBe('Slide 1 of 20: Pattern 01 · Coral Medallion Lattice');
    // Quiet while it turns by itself.
    expect(live().getAttribute('aria-live')).toBe('off');
    const img = document.querySelector('figure img');
    expect(img.getAttribute('width')).toBeTruthy();
    expect(img.getAttribute('alt').length).toBeGreaterThan(20);
  });

  it('moves with the arrow keys', async () => {
    renderAt('/create?step=show');
    press(document.body, 'ArrowRight');
    await flush(20);
    expect(live().textContent).toBe('Slide 2 of 20: Look 01 — The Pink Cape');
    press(document.body, 'ArrowLeft');
    press(document.body, 'ArrowLeft');
    await flush(20);
    expect(live().textContent).toMatch(/^Slide 20 of 20: Look 10/);
  });

  it('advances every 4.5 s, and focus on the controls holds it', () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    renderAt('/create?step=show');
    act(() => vi.advanceTimersByTime(SLIDE_MS));
    expect(live().textContent).toMatch(/^Slide 2 of 20/);
    act(() => buttonNamed('Next slide').focus());
    expect(live().getAttribute('aria-live')).toBe('polite');
    act(() => vi.advanceTimersByTime(SLIDE_MS * 3));
    expect(live().textContent).toMatch(/^Slide 2 of 20/);
  });

  it('asks the question after one full cycle, moving focus to it', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    renderAt('/create?step=show');
    for (let i = 0; i < 20; i += 1) act(() => vi.advanceTimersByTime(SLIDE_MS));
    vi.useRealTimers();
    await flush(30);
    expect(heading().textContent).toBe(QUESTION);
    expect(document.activeElement).toBe(heading());
  });

  it('Enter asks; Escape on the question returns to "Make something"', async () => {
    renderAt('/create?step=show');
    press(document.body, 'Enter');
    await flush(30);
    expect(document.activeElement).toBe(heading());
    press(document.activeElement, 'Escape');
    await flush(30);
    expect(carousel()).not.toBeNull();
    expect(document.activeElement.textContent).toBe('Make something');
  });

  it('Enter on a control keeps its own meaning', async () => {
    renderAt('/create?step=show');
    const next = buttonNamed('Next slide');
    act(() => next.focus());
    press(next, 'Enter');
    await flush(30);
    expect(carousel()).not.toBeNull();
  });
});

describe('ExperiencePage — frame chooser', () => {
  it('"Yes" opens the frames, focuses them and records the step in the URL', async () => {
    renderAt('/create');
    click(buttonNamed('Yes, let’s make one'));
    await flush(30);
    expect(heading().textContent).toBe('Choose a frame');
    expect(document.activeElement).toBe(heading());
    expect(where.current).toBe('/create?step=choose');
    // Escape is one step back: to the question, and the URL forgets the step.
    press(document.activeElement, 'Escape');
    await flush(30);
    expect(heading().textContent).toBe(QUESTION);
    expect(where.current).toBe('/create');
  });

  it('lists the seven frames with names, sizes and studio links', () => {
    renderAt('/create?step=choose');
    const links = frameLinks();
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      '/studio/new?garment=frame-bookmark',
      '/studio/new?garment=frame-mini-print',
      '/studio/new?garment=frame-postcard',
      '/studio/new?garment=frame-magnet',
      '/studio/new?garment=frame-a5-print',
      '/studio/new?garment=frame-wallpaper',
      '/studio/new?garment=frame-social',
    ]);
    expect(links[0].textContent).toBe('Bookmark2 × 6 in, 2 by 6 inches');
    expect([...document.querySelectorAll('h3')].map((h) => h.textContent)).toEqual(['To print', 'For screens']);
    expect(document.activeElement).toBe(document.body);
  });

  it('carries a known look and print through and names them', () => {
    renderAt('/create?look=4&print=archive-02');
    expect(frameLinks()[2].getAttribute('href')).toBe('/studio/new?garment=frame-postcard&look=04&print=archive-02');
    expect(document.body.textContent).toContain(
      'With the colours of Look 04 — Crimson Lattice Maxi and Print Archive 02 · Purple Ogee Damask',
    );
  });

  it('drops an unknown look or print', () => {
    renderAt('/create?step=choose&look=77&print=evil');
    expect(frameLinks()[0].getAttribute('href')).toBe('/studio/new?garment=frame-bookmark');
  });

  it('the skip button goes straight to the frames; a frame navigates into the studio', async () => {
    renderAt('/create?step=show&print=archive-06');
    click(buttonNamed('Skip to making a keepsake'));
    await flush(30);
    expect(where.current).toBe('/create?print=archive-06');
    click(frameLinks()[3]);
    await flush(30);
    expect(where.current).toBe('/studio/new?garment=frame-magnet&print=archive-06');
    expect(document.querySelector('[data-arrived]')).not.toBeNull();
  });
});
