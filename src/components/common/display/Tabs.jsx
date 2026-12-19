import { createContext, useContext, useId, useMemo } from 'react';
import { motion } from 'framer-motion';
import { useControllableState } from '@/hooks';
import { cx } from '../internal/cx.js';
import { renderIcon } from '../internal/renderIcon.jsx';
import { useReducedMotionSafe } from '../motion/useReducedMotionSafe.js';

const TabsContext = createContext(null);

function useTabs() {
  const context = useContext(TabsContext);
  if (!context) throw new Error('Tab, TabList and TabPanel must be rendered inside <Tabs>.');
  return context;
}

const idPart = (value) => String(value).replace(/\s+/g, '-');

/**
 * Tabs (WAI-ARIA tabs pattern) with a gold sliding indicator. Two forms:
 *
 * Compound:
 * ```jsx
 * <Tabs value={tab} onValueChange={setTab}>
 *   <TabList aria-label="Inspector"><Tab value="design">Design</Tab><Tab value="layers">Layers</Tab></TabList>
 *   <TabPanel value="design">…</TabPanel>
 * </Tabs>
 * ```
 * Data-driven (children, if any, become the active tab's panel; or point
 * `controls` at a panel you render yourself):
 * ```jsx
 * <Tabs label="Export type" value={tab} onValueChange={setTab} items={[{ value: 'files', label: 'Design files', icon: FileStack }]} />
 * ```
 * Arrow keys move between tabs (and select them when activation is
 * 'automatic'), Home/End jump; one tab stop.
 *
 * @param {object} props
 * @param {string | number} [props.value]
 * @param {string | number} [props.defaultValue]
 * @param {(value: string | number) => void} [props.onValueChange]  (alias: onChange)
 * @param {'automatic' | 'manual'} [props.activation='automatic']
 * @param {'horizontal' | 'vertical'} [props.orientation='horizontal']
 * @param {Array<{ value?: string | number, id?: string, label: string, icon?: import('react').ElementType, disabled?: boolean, badge?: import('react').ReactNode }>} [props.items] data-driven tabs (alias: tabs)
 * @param {string} [props.label]          tablist name in the data-driven form
 * @param {'sm' | 'md'} [props.size='md'] tab height 32 / 36 px
 * @param {boolean} [props.fullWidth]     tabs share the width
 * @param {string} [props.controls]       id of an external panel the selected tab controls
 * @param {string} [props.listClassName] @param {string} [props.panelClassName]
 */
export function Tabs({
  value,
  defaultValue,
  onValueChange,
  onChange,
  activation = 'automatic',
  orientation = 'horizontal',
  items,
  tabs,
  label,
  size = 'md',
  fullWidth = false,
  controls,
  className,
  listClassName,
  panelClassName,
  children,
}) {
  const entries = items ?? tabs;
  const firstValue = Array.isArray(entries) && entries.length ? (entries[0].value ?? entries[0].id) : undefined;
  const [current, setCurrent] = useControllableState({
    value,
    defaultValue: defaultValue ?? firstValue,
    onChange: onValueChange ?? onChange,
  });
  const baseId = useId();
  const hasChildren = children !== undefined && children !== null && children !== false;
  // Data-driven tabs without children or `controls` have no panel to point at.
  const panels = !Array.isArray(entries) || hasChildren || Boolean(controls);
  const context = useMemo(
    () => ({ value: current, select: setCurrent, baseId, activation, orientation, size, fullWidth, controls, panels }),
    [current, setCurrent, baseId, activation, orientation, size, fullWidth, controls, panels],
  );

  return (
    <TabsContext.Provider value={context}>
      <div className={cx(orientation === 'vertical' && 'flex gap-4', className)} data-orientation={orientation}>
        {Array.isArray(entries) ? (
          <>
            <TabList aria-label={label} className={listClassName}>
              {entries.map((entry) => {
                const entryValue = entry.value ?? entry.id;
                return (
                  <Tab key={String(entryValue)} value={entryValue} icon={entry.icon} disabled={entry.disabled} badge={entry.badge}>
                    {entry.label}
                  </Tab>
                );
              })}
            </TabList>
            {hasChildren ? (
              <TabPanel value={current} className={panelClassName}>
                {children}
              </TabPanel>
            ) : null}
          </>
        ) : (
          children
        )}
      </div>
    </TabsContext.Provider>
  );
}

/**
 * @param {{ 'aria-label'?: string, className?: string, children: import('react').ReactNode }} props
 */
export function TabList({ className, children, 'aria-label': ariaLabel }) {
  const { orientation, activation } = useTabs();
  const vertical = orientation === 'vertical';

  const onKeyDown = (event) => {
    const tabs = Array.from(event.currentTarget.querySelectorAll('[role="tab"]:not([disabled])'));
    const index = tabs.indexOf(document.activeElement);
    if (index < 0) return;
    const keys = vertical ? { ArrowUp: -1, ArrowDown: 1 } : { ArrowLeft: -1, ArrowRight: 1 };
    let target = null;
    if (event.key in keys) target = tabs[(index + keys[event.key] + tabs.length) % tabs.length];
    else if (event.key === 'Home') target = tabs[0];
    else if (event.key === 'End') target = tabs[tabs.length - 1];
    if (!target) return;
    event.preventDefault();
    target.focus();
    if (activation === 'automatic') target.click();
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      aria-orientation={orientation}
      onKeyDown={onKeyDown}
      className={cx(
        'relative flex',
        vertical ? 'flex-col gap-0.5 border-r border-line pr-2' : 'gap-1 overflow-x-auto border-b border-line scrollbar-none',
        className,
      )}
    >
      {children}
    </div>
  );
}

/**
 * @param {{ value: string | number, icon?: import('react').ElementType, disabled?: boolean, badge?: import('react').ReactNode, className?: string, children: import('react').ReactNode }} props
 */
export function Tab({ value, icon, disabled = false, badge, className, children }) {
  const { value: current, select, baseId, orientation, size, fullWidth, controls, panels } = useTabs();
  const { transition } = useReducedMotionSafe();
  const selected = Object.is(current, value);
  const vertical = orientation === 'vertical';
  const panelId = controls ?? `${baseId}-panel-${idPart(value)}`;

  return (
    <button
      type="button"
      role="tab"
      id={`${baseId}-tab-${idPart(value)}`}
      aria-selected={selected}
      aria-controls={!panels || (controls && !selected) ? undefined : panelId}
      tabIndex={selected ? 0 : -1}
      disabled={disabled}
      onClick={() => select(value)}
      className={cx(
        'relative inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap px-2.5 text-label font-medium text-ink-muted transition-colors duration-150',
        'hover:text-ink aria-selected:text-ink disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:text-ink-muted',
        vertical ? 'h-8 justify-start rounded-xs' : size === 'sm' ? 'h-8' : 'h-9',
        'pointer-coarse:h-11',
        fullWidth && !vertical && 'flex-1 justify-center',
        className,
      )}
    >
      {renderIcon(icon, { size: 15 })}
      <span>{children}</span>
      {badge}
      {selected ? (
        <motion.span
          aria-hidden="true"
          layoutId={`${baseId}-indicator`}
          transition={transition('base')}
          className={cx('absolute rounded-full bg-accent-text', vertical ? '-right-2.25 inset-y-1.5 w-0.5' : 'inset-x-1.5 -bottom-px h-0.5')}
        />
      ) : null}
    </button>
  );
}

/**
 * @param {{ value: string | number, keepMounted?: boolean, className?: string, children: import('react').ReactNode }} props
 */
export function TabPanel({ value, keepMounted = false, className, children }) {
  const { value: current, baseId } = useTabs();
  const selected = Object.is(current, value);
  if (!selected && !keepMounted) return null;
  return (
    <div
      role="tabpanel"
      id={`${baseId}-panel-${idPart(value)}`}
      aria-labelledby={`${baseId}-tab-${idPart(value)}`}
      tabIndex={0}
      hidden={!selected}
      className={cx('outline-offset-4', className)}
    >
      {children}
    </div>
  );
}
