import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ChevronsUpDown } from 'lucide-react';
import { cx } from '../internal/cx.js';
import { renderIcon } from '../internal/renderIcon.jsx';
import { findTypeaheadMatch, isPrintableKey, useTypeahead } from '../internal/typeahead.js';
import { FloatingPanel } from '../overlays/FloatingPanel.jsx';
import { Field, useFieldControl } from './Field.jsx';
import { INPUT_HEIGHTS } from './inputStyles.js';
import { SelectListbox } from './SelectListbox.jsx';
import { moveActive, normalizeOptions, optionMatches } from './selectOptions.js';

const NAVIGATION = { ArrowDown: 'next', ArrowUp: 'previous', Home: 'first', End: 'last', PageDown: 'pageDown', PageUp: 'pageUp' };

/**
 * Custom listbox select (ARIA select-only combobox): focus stays on the
 * trigger, the active option is announced via aria-activedescendant.
 * Closed: arrows / Enter / Space open, typing selects by label (like a native
 * select). Open: arrows, Home/End, PageUp/PageDown, typeahead, Enter/Space
 * choose; Escape, Tab or a press outside close. Groups: pass
 * `{ label, options }` entries. `searchable` adds a filter box to long lists
 * (focus moves into it while open).
 *
 * @param {object} props
 * @param {string | number | null} props.value
 * @param {(value: string | number, option: import('./selectOptions.js').SelectOption) => void} props.onChange
 * @param {Array<import('./selectOptions.js').SelectOption | import('./selectOptions.js').SelectGroup>} props.options
 * @param {import('react').ReactNode} [props.label]       renders a Field around the select
 * @param {import('react').ReactNode} [props.description]
 * @param {import('react').ReactNode} [props.error]
 * @param {boolean} [props.labelHidden]
 * @param {string} [props.placeholder='Choose…']
 * @param {boolean} [props.searchable]
 * @param {'sm' | 'md'} [props.size='sm']
 * @param {boolean} [props.disabled]
 * @param {string} [props['aria-label']]   when there is no label or Field
 */
export function Select({ label, description, error, labelHidden, required, ...rest }) {
  if (label === undefined || label === null) return <SelectControl {...rest} />;
  return (
    <Field label={label} description={description} error={error} labelHidden={labelHidden} required={required} id={rest.id} disabled={rest.disabled}>
      <SelectControl {...rest} />
    </Field>
  );
}

function SelectControl({
  value,
  onChange,
  options,
  placeholder = 'Choose…',
  searchable = false,
  size = 'sm',
  disabled,
  className,
  id,
  'aria-label': ariaLabel,
  side = 'bottom',
  align = 'start',
}) {
  const control = useFieldControl({ id, disabled });
  const isDisabled = Boolean(control.disabled);
  const { groups, flat } = useMemo(() => normalizeOptions(options), [options]);
  const selectedIndex = flat.findIndex((option) => Object.is(option.value, value));
  const selected = flat[selectedIndex] ?? null;
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [query, setQuery] = useState('');
  const triggerRef = useRef(null);
  const searchRef = useRef(null);
  const baseId = useId();
  const listboxId = `${baseId}-listbox`;
  const typeahead = useTypeahead();

  const visible = useMemo(
    () => new Set(flat.map((option, index) => (optionMatches(option, query) ? index : -1)).filter((index) => index >= 0)),
    [flat, query],
  );
  const navigable = flat.map((_, index) => index).filter((index) => visible.has(index) && !flat[index].disabled);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    document.getElementById(`${baseId}-option-${activeIndex}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [open, activeIndex, baseId]);

  const openList = (edge) => {
    if (isDisabled || flat.length === 0) return;
    setQuery('');
    const all = flat.map((_, index) => index).filter((index) => !flat[index].disabled);
    const fromSelection = all.includes(selectedIndex) ? selectedIndex : -1;
    setActiveIndex(fromSelection >= 0 ? fromSelection : moveActive(all, -1, edge === 'last' ? 'last' : 'first'));
    setOpen(true);
  };
  const close = () => setOpen(false);
  const choose = (index) => {
    const option = flat[index];
    if (!option || option.disabled) return;
    if (!Object.is(option.value, value)) onChange?.(option.value, option);
    close();
    if (searchable) triggerRef.current?.focus({ preventScroll: true });
  };

  /** Keys while the list is open (from the trigger, or the search box). */
  const handleOpenKey = (event, { typeaheadEnabled }) => {
    const move = NAVIGATION[event.key];
    if (move) {
      event.preventDefault();
      setActiveIndex((current) => moveActive(navigable, current, move));
    } else if (event.key === 'Enter' || (event.key === ' ' && typeaheadEnabled)) {
      event.preventDefault();
      choose(activeIndex);
    } else if (event.key === 'Tab') {
      // Hand focus back to the trigger first so Tab continues from there.
      triggerRef.current?.focus({ preventScroll: true });
      close();
    } else if (typeaheadEnabled && isPrintableKey(event)) {
      const labels = flat.map((option) => option.label);
      const match = findTypeaheadMatch(labels, typeahead(event.key), activeIndex, (index) => Boolean(flat[index].disabled));
      if (match >= 0) {
        event.preventDefault();
        setActiveIndex(match);
      }
    }
  };

  const onTriggerKeyDown = (event) => {
    if (isDisabled) return;
    if (open) {
      handleOpenKey(event, { typeaheadEnabled: true });
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      openList(event.key === 'ArrowUp' ? 'last' : 'first');
    } else if (isPrintableKey(event)) {
      const labels = flat.map((option) => option.label);
      const match = findTypeaheadMatch(labels, typeahead(event.key), selectedIndex, (index) => Boolean(flat[index].disabled));
      if (match >= 0) {
        event.preventDefault();
        choose(match);
      }
    }
  };

  const search = searchable
    ? {
        inputRef: searchRef,
        query,
        onQueryChange(next) {
          setQuery(next);
          const matches = flat.map((_, index) => index).filter((index) => !flat[index].disabled && optionMatches(flat[index], next));
          setActiveIndex(matches.includes(selectedIndex) ? selectedIndex : (matches[0] ?? -1));
        },
        onKeyDown: (event) => handleOpenKey(event, { typeaheadEnabled: false }),
      }
    : null;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={open && !searchable && activeIndex >= 0 ? `${baseId}-option-${activeIndex}` : undefined}
        aria-label={control['aria-labelledby'] ? undefined : ariaLabel}
        {...control}
        disabled={isDisabled}
        onClick={() => (open ? close() : openList('first'))}
        onKeyDown={onTriggerKeyDown}
        onBlur={searchable ? undefined : close}
        className={cx(
          'flex w-full min-w-0 items-center gap-2 rounded-sm border border-line bg-sunken px-2.5 text-left text-body text-ink',
          'transition-colors duration-150 hover:border-line-strong aria-expanded:border-accent',
          'aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:border-line',
          INPUT_HEIGHTS[size] ?? INPUT_HEIGHTS.sm,
          className,
        )}
      >
        {selected?.icon ? renderIcon(selected.icon, { size: 15, className: 'shrink-0 text-ink-muted' }) : null}
        <span className={cx('min-w-0 flex-1 truncate', !selected && 'text-ink-subtle')}>{selected?.label ?? placeholder}</span>
        <ChevronsUpDown aria-hidden="true" size={14} strokeWidth={1.75} className="shrink-0 text-ink-subtle" />
      </button>
      <FloatingPanel
        open={open}
        anchorRef={triggerRef}
        insideRefs={[triggerRef]}
        onDismiss={close}
        initialFocus={searchable ? searchRef : 'none'}
        returnFocus={searchable ? triggerRef : false}
        matchAnchorWidth
        side={side}
        align={align}
        offset={4}
        className="flex max-w-[min(24rem,var(--available-width))] flex-col p-0"
      >
        <SelectListbox
          baseId={baseId}
          listboxId={listboxId}
          groups={groups}
          flat={flat}
          visible={visible}
          selectedIndex={selectedIndex}
          activeIndex={activeIndex}
          onActivate={setActiveIndex}
          onChoose={choose}
          labelledBy={control['aria-labelledby']}
          ariaLabel={ariaLabel}
          search={search}
        />
      </FloatingPanel>
    </>
  );
}
