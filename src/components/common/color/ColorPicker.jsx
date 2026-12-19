import { useId, useRef, useState } from 'react';
import { Pipette } from 'lucide-react';
import { reportError } from '@/utils';
import { IconButton } from '../buttons/IconButton.jsx';
import { cx } from '../internal/cx.js';
import { INPUT_FOCUS_WITHIN } from '../forms/inputStyles.js';
import { hexToHsv, hsvToHex, normalizeHex } from './colorMath.js';
import { HueSlider } from './HueSlider.jsx';
import { SaturationArea } from './SaturationArea.jsx';
import { SwatchGrid } from './SwatchGrid.jsx';
import { useRecentColors } from './useRecentColors.js';

const NEUTRAL = '#808080';
const hasEyeDropper = () => typeof window !== 'undefined' && 'EyeDropper' in window;

/** HSV for a hex value, keeping the previous hue for greys (hue is undefined there). */
function hsvFor(hex, previousHue) {
  const hsv = hexToHsv(hex);
  return hsv.s === 0 || hsv.v === 0 ? { ...hsv, h: previousHue } : hsv;
}

/**
 * Colour picker panel: saturation/brightness plane, hue strip, hex entry
 * with validation, optional swatch row, EyeDropper (where the browser has
 * it) and recent colours (localStorage, shared across pickers and tabs).
 *
 * @param {object} props
 * @param {string | null} props.value          '#rrggbb', or null for "no colour" when allowNone
 * @param {(hex: string | null) => void} props.onChange
 * @param {() => void} [props.onChangeStart]   drag / key gesture began (history)
 * @param {() => void} [props.onChangeEnd]
 * @param {string[]} [props.swatches]          e.g. the project's colour story
 * @param {string} [props.swatchesLabel='Palette']
 * @param {boolean} [props.allowNone]
 * @param {boolean} [props.showRecent=true]
 */
export function ColorPicker({
  value,
  onChange,
  onChangeStart,
  onChangeEnd,
  swatches = [],
  swatchesLabel = 'Palette',
  allowNone = false,
  showRecent = true,
  className,
}) {
  const hex = normalizeHex(value);
  const [hsv, setHsv] = useState(() => hexToHsv(hex ?? NEUTRAL));
  const [syncedHex, setSyncedHex] = useState(hex);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState(null);
  const [recent, remember] = useRecentColors();
  const errorId = useId();
  const lastEmittedRef = useRef(hex);

  // Follow outside changes (undo, another control) without losing the hue of greys.
  if (hex !== syncedHex) {
    setSyncedHex(hex);
    if (hex && hex !== hsvToHex(hsv)) setHsv(hsvFor(hex, hsv.h));
  }

  const emit = (next) => {
    setHsv(next);
    const nextHex = hsvToHex(next);
    if (nextHex === lastEmittedRef.current) return;
    lastEmittedRef.current = nextHex;
    onChange?.(nextHex);
  };

  const pick = (nextHex, { record = false } = {}) => {
    setError(null);
    setDraft(null);
    if (nextHex === null) {
      lastEmittedRef.current = null;
      onChange?.(null);
      return;
    }
    setHsv(hsvFor(nextHex, hsv.h));
    lastEmittedRef.current = nextHex;
    onChange?.(nextHex);
    if (record) remember(nextHex);
  };

  const endGesture = () => {
    if (lastEmittedRef.current) remember(lastEmittedRef.current);
    onChangeEnd?.();
  };

  const commitDraft = () => {
    if (draft === null) return;
    const parsed = normalizeHex(draft);
    if (!parsed) {
      setError('Use 3 or 6 hex digits, for example A8823F.');
      return;
    }
    pick(parsed, { record: true });
  };

  const sampleScreen = async () => {
    try {
      const result = await new window.EyeDropper().open();
      const sampled = normalizeHex(result?.sRGBHex);
      if (sampled) pick(sampled, { record: true });
    } catch (caught) {
      // Pressing Escape cancels the eyedropper: that is not an error.
      if (caught?.name === 'AbortError') return;
      reportError(caught, 'EyeDropper failed');
      setError('The colour could not be picked from the screen.');
    }
  };

  const shownHex = (hex ?? '').replace('#', '').toUpperCase();
  return (
    <div className={cx('grid w-[17rem] max-w-full gap-3', className)}>
      <SaturationArea
        hue={hsv.h}
        saturation={hsv.s}
        brightness={hsv.v}
        color={hsvToHex(hsv)}
        onChange={({ s, v }) => emit({ ...hsv, s, v })}
        onChangeStart={onChangeStart}
        onChangeEnd={endGesture}
      />
      <div className="flex items-center gap-2">
        {hasEyeDropper() ? <IconButton icon={Pipette} label="Pick a colour from the screen" size="sm" variant="secondary" onClick={sampleScreen} /> : null}
        <HueSlider hue={hsv.h} onChange={(h) => emit({ ...hsv, h })} onChangeStart={onChangeStart} onChangeEnd={endGesture} />
      </div>
      <div className="grid gap-1">
        <label
          className={cx(
            'flex h-8 items-center gap-2 rounded-sm border border-line bg-sunken px-2.5 text-body transition-colors duration-150 hover:border-line-strong pointer-coarse:h-11',
            INPUT_FOCUS_WITHIN,
            'has-[input[aria-invalid=true]]:border-danger',
          )}
        >
          <span className="text-label font-medium text-ink-subtle">Hex</span>
          <span aria-hidden="true" className="text-ink-subtle">
            #
          </span>
          <input
            value={draft ?? shownHex}
            onChange={(event) => {
              setError(null);
              setDraft(event.target.value.replace(/[^0-9a-f#]/gi, '').slice(0, 7));
            }}
            onBlur={commitDraft}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                commitDraft();
              } else if (event.key === 'Escape' && draft !== null) {
                event.preventDefault();
                setDraft(null);
                setError(null);
              }
            }}
            onFocus={(event) => event.currentTarget.select()}
            aria-label="Hex colour"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            spellCheck={false}
            autoComplete="off"
            maxLength={7}
            placeholder={allowNone ? 'None' : '000000'}
            className="h-full min-w-0 flex-1 bg-transparent font-medium uppercase tabular text-ink outline-none placeholder:text-ink-subtle focus-visible:outline-none"
          />
          <span aria-hidden="true" className="size-4 shrink-0 rounded-xs shadow-hairline ring-1 ring-inset ring-ink/10" style={{ backgroundColor: hex ?? 'transparent' }} />
        </label>
        {error ? (
          <p id={errorId} role="alert" className="text-label font-medium text-danger">
            {error}
          </p>
        ) : null}
      </div>
      {swatches.length > 0 || allowNone ? (
        <SwatchGrid label={swatchesLabel} colors={swatches} value={hex} allowNone={allowNone} onSelect={(color) => pick(color)} />
      ) : null}
      {showRecent && recent.length > 0 ? <SwatchGrid label="Recent" colors={recent} value={hex} onSelect={(color) => pick(color)} /> : null}
    </div>
  );
}
