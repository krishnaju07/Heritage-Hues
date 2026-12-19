import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { useConfirm, useTheme, useToast } from '@/components/common';
import { cleanup, render } from '@/components/common/internal/testing.jsx';
import { useSettingsStore } from '@/stores';
import { AppProviders } from './providers.jsx';

let captured = null;
function Probe() {
  captured = { theme: useTheme(), toast: useToast(), confirm: useConfirm() };
  return null;
}

beforeEach(() => {
  act(() => useSettingsStore.setState({ theme: 'light' }));
});
afterEach(() => {
  cleanup();
  delete document.documentElement.dataset.theme;
});

describe('AppProviders', () => {
  it('provides theme, toasts and confirm, and applies the stored theme to <html>', () => {
    render(
      <AppProviders>
        <Probe />
      </AppProviders>,
    );
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(typeof captured.toast.success).toBe('function');
    expect(typeof captured.confirm).toBe('function');
    expect(captured.theme).toMatchObject({ theme: 'light', resolvedTheme: 'light', canChange: true });
  });

  it('writes theme changes through the settings store', () => {
    render(
      <AppProviders>
        <Probe />
      </AppProviders>,
    );
    act(() => captured.theme.setTheme('dark'));
    expect(useSettingsStore.getState().theme).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(() => captured.theme.setTheme('sepia')).toThrow();
  });

  it('resolves "system" without matchMedia to light, and honours an override', () => {
    act(() => useSettingsStore.setState({ theme: 'system' }));
    const { rerender } = render(
      <AppProviders>
        <Probe />
      </AppProviders>,
    );
    expect(captured.theme.resolvedTheme).toBe('light');
    rerender(
      <AppProviders theme="dark">
        <Probe />
      </AppProviders>,
    );
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
