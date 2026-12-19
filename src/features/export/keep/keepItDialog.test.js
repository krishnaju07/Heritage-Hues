import { describe, expect, it } from 'vitest';
import { getKeepsakeFormat } from '@/assets/keepsakes';
import { BRAND } from '@/config/brand.js';
import { KEEPSAKE_SIGNATURE, keepsakeSizeLine } from './KeepItDialog.jsx';

describe('Keep it', () => {
  it('names the keepsake and its exact download pixels', () => {
    expect(keepsakeSizeLine(getKeepsakeFormat('bookmark'))).toBe('Bookmark · 600 × 1800 px');
    expect(keepsakeSizeLine(null)).toBe('');
  });

  it('signs every keepsake with the client line', () => {
    expect(KEEPSAKE_SIGNATURE.text).toBe(BRAND.keepsakeSignature);
    expect(KEEPSAKE_SIGNATURE.mark.viewBox).toBeTruthy();
  });
});
