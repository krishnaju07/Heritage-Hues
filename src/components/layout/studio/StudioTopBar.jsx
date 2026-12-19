import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Ellipsis,
  Eye,
  FilePlus,
  FileStack,
  Gift,
  Keyboard,
  Moon,
  Presentation,
  Redo2,
  Sun,
  Undo2,
} from 'lucide-react';
import { getGarment } from '@/assets/garments';
import { BrandMark } from '@/components/brand';
import { Button, IconButton, Menu, MenuItem, MenuSeparator } from '@/components/common';
import { BRAND } from '@/config/brand.js';
import { toAriaKeyShortcuts } from '@/hooks';
import { useProjectStore, useSettingsStore } from '@/stores';
import { cn } from '@/utils';
import { ProjectTitleField } from './ProjectTitleField.jsx';
import { SaveStatus } from './SaveStatus.jsx';
import { ThemeToggle, useResolvedTheme } from './ThemeToggle.jsx';

/**
 * @typedef {object} StudioTopBarProps
 * @property {'desktop'|'tablet'|'phone'} [layout='desktop']
 * @property {(name: string) => void} onRename
 * @property {() => void} onExport        opens the Export Studio (keepsakes)
 * @property {() => void} onNewProject
 * @property {() => void} onShortcuts
 * @property {() => void} onPreview
 * @property {() => void} onPresent
 * @property {() => void} [onRetrySave]
 * @property {boolean} [persistent=true]  storage keeps data across visits
 * @property {Partial<Record<'undo'|'redo'|'preview'|'shortcuts'|'export', string>>} [shortcuts]
 *   useHotkeys combos of the commands (shown in tooltips and aria-keyshortcuts)
 * @property {boolean} [frameMode=false]  a keepsake frame is open (docs/EXPERIENCE.md §3)
 * @property {() => void} [onKeepIt]      frame mode: opens the Keep it dialog
 */

function HomeLink({ compact, lockup = false }) {
  return (
    <Link
      to="/"
      aria-label={`Back to ${BRAND.product} home`}
      className={cn(
        'group flex h-10 shrink-0 items-center gap-2 rounded-md pl-1.5 pr-2 text-ink-muted',
        'transition-colors duration-150 hover:bg-sunken hover:text-ink',
        'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-focus pointer-coarse:h-11',
      )}
    >
      <ArrowLeft
        aria-hidden
        size={16}
        strokeWidth={1.75}
        className="transition-transform duration-150 group-hover:-translate-x-0.5 motion-reduce:transition-none"
      />
      <BrandMark size={26} />
      {!compact && lockup ? (
        <span className="hidden flex-col leading-none lg:flex">
          <span className="type-serif whitespace-nowrap text-lede leading-none text-ink">{BRAND.product}</span>
          <span className="mt-1 whitespace-nowrap font-sans text-micro font-medium tracking-wide text-ink-muted [font-variant-caps:all-small-caps]">
            {BRAND.lockup}
          </span>
        </span>
      ) : !compact ? (
        <span className="type-serif hidden whitespace-nowrap text-lede leading-none text-ink lg:inline">
          {BRAND.product}
        </span>
      ) : null}
    </Link>
  );
}

/**
 * Studio top bar: home link with the brand lockup, the editable design name and
 * autosave status, undo/redo, preview, present, theme, shortcuts, New design and
 * the primary "Keep & export". On phones the secondary actions fold into a menu.
 * @param {StudioTopBarProps} props
 */
export function StudioTopBar({
  layout = 'desktop',
  onRename,
  onExport,
  onNewProject,
  onShortcuts,
  onPreview,
  onPresent,
  onRetrySave,
  persistent = true,
  shortcuts = {},
  frameMode = false,
  onKeepIt,
}) {
  const name = useProjectStore((s) => s.project?.name ?? '');
  const garmentId = useProjectStore((s) => s.project?.garmentId);
  const save = useProjectStore((s) => s.save);
  const canUndo = useProjectStore((s) => s.past.length > 0);
  const canRedo = useProjectStore((s) => s.future.length > 0);
  const undo = useProjectStore((s) => s.undo);
  const redo = useProjectStore((s) => s.redo);
  const setTheme = useSettingsStore((s) => s.setTheme);
  const resolvedTheme = useResolvedTheme();
  const garmentName = getGarment(garmentId)?.name ?? 'Design';
  const phone = layout === 'phone';

  const titleBlock = (
    <div className="flex min-w-0 flex-1 items-center gap-1">
      <div className="flex min-w-0 flex-col">
        <p className="type-eyebrow hidden truncate pl-2 leading-none text-ink-subtle md:block">
          {BRAND.studio} · {garmentName}
        </p>
        <ProjectTitleField value={name} onCommit={onRename} />
      </div>
      <SaveStatus
        status={save?.status ?? 'idle'}
        savedAt={save?.savedAt ?? null}
        persistent={persistent}
        onRetry={onRetrySave}
        compact={layout !== 'desktop'}
      />
    </div>
  );
  const history = (
    <div role="group" aria-label="History" className="flex items-center">
      <IconButton icon={Undo2} label="Undo" shortcut={shortcuts.undo} disabled={!canUndo} onClick={undo} tooltipSide="bottom" />
      <IconButton icon={Redo2} label="Redo" shortcut={shortcuts.redo} disabled={!canRedo} onClick={redo} tooltipSide="bottom" />
    </div>
  );

  if (frameMode) {
    // Keepsake frames: lockup, title, history, save status and Keep it; the rest folds into a menu.
    return (
      <header className="relative z-30 flex h-topbar shrink-0 items-center gap-1.5 border-b border-line bg-surface px-2 md:gap-2 md:px-3">
        <h1 className="sr-only">
          {name} — {BRAND.studio}
        </h1>
        <HomeLink compact={phone} lockup />
        <span aria-hidden className="mx-1 hidden h-6 w-px bg-line md:block" />
        {titleBlock}
        {history}
        <Menu
          label="More actions"
          align="end"
          trigger={<IconButton icon={Ellipsis} label="More actions" tooltipSide="bottom" />}
        >
          <MenuItem icon={FileStack} onSelect={onExport}>
            Export Studio
          </MenuItem>
          <MenuItem icon={Eye} onSelect={onPreview}>
            Preview
          </MenuItem>
          <MenuItem
            icon={resolvedTheme === 'dark' ? Sun : Moon}
            onSelect={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          >
            {resolvedTheme === 'dark' ? 'Light theme' : 'Dark theme'}
          </MenuItem>
          {!phone ? (
            <MenuItem icon={Keyboard} onSelect={onShortcuts}>
              Keyboard shortcuts
            </MenuItem>
          ) : null}
          <MenuSeparator />
          <MenuItem icon={FilePlus} onSelect={onNewProject}>
            New keepsake
          </MenuItem>
        </Menu>
        <span data-coach="export" className="ml-1 inline-flex">
          <Button
            variant="primary"
            size="sm"
            icon={Gift}
            onClick={onKeepIt}
            aria-keyshortcuts={shortcuts.export ? toAriaKeyShortcuts(shortcuts.export) : undefined}
          >
            Keep it
          </Button>
        </span>
      </header>
    );
  }

  return (
    <header className="relative z-30 flex h-topbar shrink-0 items-center gap-1.5 border-b border-line bg-surface px-2 md:gap-2 md:px-3">
      <h1 className="sr-only">
        {name} — {BRAND.studio}
      </h1>
      <HomeLink compact={phone} />
      <span aria-hidden className="mx-1 hidden h-6 w-px bg-line md:block" />

      {titleBlock}

      {history}

      {phone ? (
        <Menu
          label="More actions"
          align="end"
          trigger={<IconButton icon={Ellipsis} label="More actions" tooltipSide="bottom" />}
        >
          <MenuItem icon={Eye} onSelect={onPreview}>
            Preview
          </MenuItem>
          <MenuItem icon={Presentation} onSelect={onPresent}>
            Present
          </MenuItem>
          <MenuItem
            icon={resolvedTheme === 'dark' ? Sun : Moon}
            onSelect={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          >
            {resolvedTheme === 'dark' ? 'Light theme' : 'Dark theme'}
          </MenuItem>
          <MenuSeparator />
          <MenuItem icon={FilePlus} onSelect={onNewProject}>
            New design
          </MenuItem>
        </Menu>
      ) : (
        <>
          <span aria-hidden className="mx-1 h-6 w-px bg-line" />
          <div role="group" aria-label="View" className="flex items-center">
            <IconButton
              icon={Eye}
              label="Preview"
              shortcut={shortcuts.preview}
              onClick={onPreview}
              tooltipSide="bottom"
            />
            <IconButton
              icon={Presentation}
              label="Present"
              onClick={onPresent}
              tooltipSide="bottom"
            />
            <ThemeToggle />
            <IconButton
              icon={Keyboard}
              label="Keyboard shortcuts"
              shortcut={shortcuts.shortcuts}
              onClick={onShortcuts}
              tooltipSide="bottom"
            />
          </div>
          <span aria-hidden className="mx-1 h-6 w-px bg-line" />
          <Button
            variant="ghost"
            size="sm"
            icon={FilePlus}
            onClick={onNewProject}
            className="hidden xl:inline-flex"
          >
            New design
          </Button>
          <IconButton
            icon={FilePlus}
            label="New design"
            onClick={onNewProject}
            tooltipSide="bottom"
            className="xl:hidden"
          />
        </>
      )}

      {/* Phones keep this action in the bottom tab bar ("Keep"). */}
      {!phone ? (
        <span data-coach="export" className="ml-1 inline-flex">
          <Button
            variant="primary"
            size="sm"
            icon={Gift}
            onClick={onExport}
            aria-keyshortcuts={shortcuts.export ? toAriaKeyShortcuts(shortcuts.export) : undefined}
          >
            Keep &amp; export
          </Button>
        </span>
      ) : null}
    </header>
  );
}
