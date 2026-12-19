import { describe, expect, it } from 'vitest';
import { COACH_EDGE, COACH_GAP, findCoachTarget, placeCoachCard } from './coachPlacement.js';

const viewport = { width: 1440, height: 900 };
const card = { width: 288, height: 180 };

describe('placeCoachCard', () => {
  it('puts the card to the right of a left-side panel, vertically centred', () => {
    const p = placeCoachCard({ top: 56, left: 56, width: 288, height: 844 }, card, viewport);
    expect(p.side).toBe('right');
    expect(p.left).toBe(56 + 288 + COACH_GAP);
    expect(p.top).toBe(56 + 844 / 2 - 90);
  });

  it('puts the card to the left of a top-right button', () => {
    const p = placeCoachCard({ top: 10, left: 1300, width: 128, height: 36 }, card, viewport);
    expect(p.side).toBe('left');
    expect(p.left).toBe(1300 - COACH_GAP - 288);
    expect(p.top).toBe(COACH_EDGE);
  });

  it('places the card inside a target that fills the screen (the canvas)', () => {
    const p = placeCoachCard({ top: 56, left: 344, width: 800, height: 844 }, card, viewport);
    expect(p.side).toBe('inside');
    expect(p.top).toBe(56 + COACH_GAP * 2);
    expect(p.left).toBe(344 + COACH_GAP * 2);
  });

  it('falls back to above a bottom tab on a phone and stays on screen', () => {
    const phone = { width: 390, height: 844 };
    const p = placeCoachCard({ top: 788, left: 290, width: 97, height: 56 }, card, phone);
    expect(p.side).toBe('top');
    expect(p.top).toBe(788 - COACH_GAP - 180);
    expect(p.left).toBe(390 - 288 - COACH_EDGE);
  });

  it('clamps into tiny viewports', () => {
    const p = placeCoachCard({ top: 0, left: 0, width: 50, height: 50 }, card, {
      width: 200,
      height: 150,
    });
    expect(p.left).toBe(COACH_EDGE);
    expect(p.top).toBe(COACH_EDGE);
  });
});

describe('findCoachTarget', () => {
  it('returns null without a document or a match', () => {
    expect(findCoachTarget('library', null)).toBeNull();
    expect(findCoachTarget('nothing-here')).toBeNull();
  });

  it('skips targets that are not laid out', () => {
    document.body.innerHTML =
      '<div data-coach="export" id="hidden"></div><div data-coach="export" id="shown"></div>';
    const shown = document.getElementById('shown');
    shown.getBoundingClientRect = () => ({
      top: 0,
      left: 0,
      width: 10,
      height: 10,
      right: 10,
      bottom: 10,
    });
    expect(findCoachTarget('export')).toBe(shown);
    document.body.innerHTML = '';
  });
});
