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
          <Route path="/" element={<ExperiencePage />} />
          <Route path="*" element={<p data-arrived="">arrived</p>} />
        </Routes>
      </MemoryRouter>
    </UIProviders>,
  );
}

const live = () => document.querySelector('p[aria-live]');
const heading = () => document.querySelector('h2');
const buttonNamed = (name) =>
  [...document.querySelectorAll('button')].find((b) => (b.getAttribute('aria-label') ?? b.textContent).trim() === name);
const frameLinks = () => [...document.querySelectorAll('a[data-frame]')];

afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

describe('ExperiencePage — slideshow', () => {
  it('renders a labelled carousel with chrome, dots and a polite caption on demand', () => {
    renderAt('/');
    const carousel = document.querySelector('[aria-roledescription="carousel"]');
    expect(carousel.getAttribute('aria-label')).toBe('Hues Collection 1 — Where Ajrakh Meets Kalamkari');
    expect(document.querySelector('a[href="/lookbook"]').textContent).toBe('Lookbook');
    expect(document.querySelectorAll('button[aria-label^="Slide "]').length).toBe(20);
    expect(document.querySelector('button[aria-current="true"]').getAttribute('aria-label')).toMatch(/^Slide 1:/);
    expect(live().textContent).toBe('Slide 1 of 20: Pattern 01 · Coral Medallion Lattice');
    // Quiet while it turns by itself.
    expect(live().getAttribute('aria-live')).toBe('off');
    const img = document.querySelector('figure img');
    expect(img.getAttribute('width')).toBeTruthy();
    expect(img.getAttribute('alt').length).toBeGreaterThan(20);
  });

  it('moves with the arrow keys and announces the slide politely', async () => {
    renderAt('/');
    press(document.body, 'ArrowRight');
    await flush(20);
    expect(live().textContent).toBe('Slide 2 of 20: Look 01 — The Pink Cape');
    press(document.body, 'ArrowLeft');
    press(document.body, 'ArrowLeft');
    await flush(20);
    expect(live().textContent).toMatch(/^Slide 20 of 20: Look 10/);
  });

  it('advances every 4.5 s, and focus on the controls holds it', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    renderAt('/');
    act(() => vi.advanceTimersByTime(SLIDE_MS));
    expect(live().textContent).toMatch(/^Slide 2 of 20/);
    act(() => buttonNamed('Next slide').focus());
    expect(live().getAttribute('aria-live')).toBe('polite');
    act(() => vi.advanceTimersByTime(SLIDE_MS * 3));
    expect(live().textContent).toMatch(/^Slide 2 of 20/);
  });

  it('asks the question after one full cycle', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    renderAt('/');
    for (let i = 0; i < 20; i += 1) act(() => vi.advanceTimersByTime(SLIDE_MS));
    vi.useRealTimers();
    await flush(30);
    expect(heading().textContent).toBe('Want to make something of your own?');
    expect(document.activeElement).toBe(heading());
  });
});

describe('ExperiencePage — the question', () => {
  it('Enter asks; focus moves to the question; Escape returns to "Make something"', async () => {
    renderAt('/');
    press(document.body, 'Enter');
    await flush(30);
    expect(heading().textContent).toBe('Want to make something of your own?');
    expect(document.activeElement).toBe(heading());
    press(document.activeElement, 'Escape');
    await flush(30);
    expect(document.querySelector('[aria-roledescription="carousel"]')).not.toBeNull();
    expect(document.activeElement.textContent).toBe('Make something');
  });

  it('Enter on a control keeps its own meaning', async () => {
    renderAt('/');
    const next = buttonNamed('Next slide');
    act(() => next.focus());
    press(next, 'Enter');
    await flush(30);
    expect(document.querySelector('[aria-roledescription="carousel"]')).not.toBeNull();
  });

  it('"Keep looking" returns to the show; "Yes" opens the frames', async () => {
    renderAt('/');
    click(buttonNamed('Make something'));
    await flush(30);
    click(buttonNamed('Keep looking'));
    await flush(30);
    expect(document.querySelector('[aria-roledescription="carousel"]')).not.toBeNull();
    click(buttonNamed('Make something'));
    await flush(30);
    click(buttonNamed('Yes, let’s make one'));
    await flush(30);
    expect(heading().textContent).toBe('Choose a frame');
    expect(document.activeElement).toBe(heading());
    expect(where.current).toBe('/?step=frames');
  });
});

describe('ExperiencePage — frame chooser', () => {
  it('lists the seven frames with names, sizes and studio links', () => {
    renderAt('/?step=frames');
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
    // A deep link does not move focus on load.
    expect(document.activeElement).toBe(document.body);
  });

  it('passes a known ?print= through and names it', () => {
    renderAt('/?step=frames&print=archive-04');
    expect(frameLinks()[2].getAttribute('href')).toBe('/studio/new?garment=frame-postcard&print=archive-04');
    expect(document.body.textContent).toContain('Print Archive 04 · Magenta Star Rosette');
  });

  it('drops an unknown ?print=', () => {
    renderAt('/?step=frames&print=evil');
    expect(frameLinks()[0].getAttribute('href')).toBe('/studio/new?garment=frame-bookmark');
  });

  it('navigates into the studio with a push, and Escape goes back to the show', async () => {
    renderAt('/?print=archive-06');
    click(buttonNamed('Skip to making a keepsake'));
    await flush(30);
    expect(where.current).toBe('/?print=archive-06&step=frames');
    press(document.activeElement, 'Escape');
    await flush(30);
    expect(where.current).toBe('/?print=archive-06');
    click(buttonNamed('Skip to making a keepsake'));
    await flush(30);
    click(frameLinks()[3]);
    await flush(30);
    expect(where.current).toBe('/studio/new?garment=frame-magnet&print=archive-06');
    expect(document.querySelector('[data-arrived]')).not.toBeNull();
  });
});
