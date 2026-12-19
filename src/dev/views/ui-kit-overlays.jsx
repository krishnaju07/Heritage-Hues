import { useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  BringToFront,
  Copy,
  FlipHorizontal2,
  Group,
  Layers,
  Lock,
  MoreHorizontal,
  SendToBack,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import {
  Button,
  ContextMenu,
  Dialog,
  IconButton,
  Menu,
  MenuCheckboxItem,
  MenuItem,
  MenuLabel,
  MenuSeparator,
  MenuSub,
  Popover,
  Select,
  Sheet,
  Slider,
  Switch,
  TextField,
  Tooltip,
  UIProviders,
  useConfirm,
  useToast,
} from '@/components/common';
import { STAGE_BACKGROUNDS } from '@/constants';

const LAB_THEME = new URLSearchParams(window.location.search).get('theme') === 'dark' ? 'dark' : 'light';

function Panel({ eyebrow, title, children }) {
  return (
    <section className="bg-surface p-6">
      <p className="type-eyebrow text-accent-text">{eyebrow}</p>
      <h2 className="type-serif mt-1 text-heading text-headline">{title}</h2>
      <div className="mt-5 flex flex-wrap items-center gap-3">{children}</div>
    </section>
  );
}

function ArrangeItems({ snap, setSnap, guides, setGuides, onAction }) {
  return (
    <>
      <MenuLabel>Order</MenuLabel>
      <MenuItem icon={BringToFront} shortcut="mod+shift+]" onSelect={() => onAction('Brought to front')}>Bring to front</MenuItem>
      <MenuItem icon={SendToBack} shortcut="mod+shift+[" onSelect={() => onAction('Sent to back')}>Send to back</MenuItem>
      <MenuSub label="Align" icon={AlignCenter}>
        <MenuItem icon={AlignLeft} onSelect={() => onAction('Aligned left')}>Left edges</MenuItem>
        <MenuItem icon={AlignCenter} onSelect={() => onAction('Centred on garment')}>Garment centre</MenuItem>
        <MenuItem icon={AlignRight} onSelect={() => onAction('Aligned right')}>Right edges</MenuItem>
      </MenuSub>
      <MenuSeparator />
      <MenuItem icon={Copy} shortcut="mod+d" onSelect={() => onAction('Duplicated')}>Duplicate</MenuItem>
      <MenuItem icon={Group} shortcut="mod+g" description="Selected motifs move together" onSelect={() => onAction('Grouped')}>Group</MenuItem>
      <MenuItem icon={FlipHorizontal2} disabled>Flip (select a motif)</MenuItem>
      <MenuItem icon={Lock} shortcut="mod+l" onSelect={() => onAction('Locked')}>Lock</MenuItem>
      <MenuSeparator />
      <MenuCheckboxItem checked={snap} onCheckedChange={setSnap} shortcut="g">Snap to grid</MenuCheckboxItem>
      <MenuCheckboxItem checked={guides} onCheckedChange={setGuides}>Alignment guides</MenuCheckboxItem>
      <MenuSeparator />
      <MenuItem icon={Trash2} tone="danger" shortcut="delete" onSelect={() => onAction('Deleted')}>Delete</MenuItem>
    </>
  );
}

function OverlayLab() {
  const toast = useToast();
  const confirm = useConfirm();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sheetSide, setSheetSide] = useState(null);
  const [snap, setSnap] = useState(true);
  const [guides, setGuides] = useState(false);
  const [stage, setStage] = useState('ivory');
  const [shadow, setShadow] = useState(true);
  const [realism, setRealism] = useState(0.7);
  const [name, setName] = useState('Look 11 — Indigo Jaal');
  const [log, setLog] = useState('Nothing yet');
  const act = (message) => setLog(message);

  const deleteLook = async () => {
    const yes = await confirm({
      title: 'Delete “The Pink Cape”?',
      description: 'The look and its keepsakes are removed from this collection. This cannot be undone.',
      confirmLabel: 'Delete look',
      tone: 'danger',
    });
    act(yes ? 'Confirmed: deleted' : 'Cancelled');
    if (yes) toast.success('Look deleted', { action: { label: 'Undo', onClick: () => act('Undo pressed') } });
  };

  return (
    <div className="grid gap-px bg-line lg:grid-cols-2">
      <Panel eyebrow="01 · Hints" title="Tooltips">
        <div className="flex items-center gap-1 rounded-lg border border-line bg-raised p-1 shadow-float">
          <IconButton id="tip-copy" icon={Copy} label="Duplicate" shortcut="mod+d" tooltipSide="bottom" />
          <IconButton icon={Layers} label="Layers" shortcut="l" tooltipSide="bottom" />
          <IconButton icon={Lock} label="Lock" shortcut="mod+l" tooltipSide="bottom" />
        </div>
        <Tooltip content="Print Archive 04 — magenta star rosette">
          <Button variant="ghost">Hover me (described)</Button>
        </Tooltip>
      </Panel>

      <Panel eyebrow="02 · Anchored" title="Popover and menus">
        <Popover
          label="Stage"
          trigger={
            <Button id="open-popover" icon={SlidersHorizontal}>
              Stage
            </Button>
          }
        >
          {({ close }) => (
            <div className="grid w-64 gap-4">
              <p className="type-eyebrow text-ink-subtle">Stage</p>
              <Select label="Background" value={stage} onChange={setStage} options={STAGE_BACKGROUNDS.map((b) => ({ value: b.id, label: b.label }))} />
              <Switch label="Cast shadow" checked={shadow} onCheckedChange={setShadow} />
              <Slider label="Realism" value={realism} min={0} max={1} step={0.01} unit="%" format={(v) => String(Math.round(v * 100))} parse={(t) => Number(t) / 100} onChange={setRealism} />
              <Button variant="primary" size="sm" onClick={close}>
                Done
              </Button>
            </div>
          )}
        </Popover>
        <Menu label="Arrange" trigger={<Button id="open-menu">Arrange</Button>}>
          <ArrangeItems snap={snap} setSnap={setSnap} guides={guides} setGuides={setGuides} onAction={act} />
        </Menu>
        <Menu label="More" align="end" trigger={<IconButton id="open-more" icon={MoreHorizontal} label="More actions" />}>
          <MenuItem onSelect={() => act('Renamed')}>Rename</MenuItem>
          <MenuItem onSelect={() => act('Moved')}>Move to collection…</MenuItem>
          <MenuItem tone="danger" onSelect={deleteLook}>Delete look…</MenuItem>
        </Menu>
        <p className="w-full text-label text-ink-subtle" aria-live="polite">
          Last action: <span className="text-ink">{log}</span>
        </p>
      </Panel>

      <Panel eyebrow="03 · Right click" title="Context menu">
        <ContextMenu label="Canvas" trigger={<div id="ctx-area" tabIndex={0} className="bg-dotgrid flex h-44 w-full items-center justify-center rounded-md border border-line text-label text-ink-muted">Right-click here, or focus and press Shift+F10</div>}>
          <ArrangeItems snap={snap} setSnap={setSnap} guides={guides} setGuides={setGuides} onAction={act} />
        </ContextMenu>
      </Panel>

      <Panel eyebrow="04 · Modal" title="Dialogs, sheets, confirm, toasts">
        <Button id="open-dialog" variant="primary" onClick={() => setDialogOpen(true)}>
          New look…
        </Button>
        <Button id="open-confirm" variant="danger" icon={Trash2} onClick={deleteLook}>
          Delete look…
        </Button>
        <Button id="open-sheet" onClick={() => setSheetSide('right')}>
          Layers sheet
        </Button>
        <Button id="open-bottom" onClick={() => setSheetSide('bottom')}>
          Bottom sheet
        </Button>
        <div className="flex w-full flex-wrap gap-2">
          <Button id="toast-success" variant="ghost" size="sm" onClick={() => toast.success('Saved to your projects')}>
            Success toast
          </Button>
          <Button id="toast-error" variant="ghost" size="sm" onClick={() => toast.error(new Error('internal detail'), { title: 'Export failed' })}>
            Error toast
          </Button>
          <Button id="toast-info" variant="ghost" size="sm" onClick={() => toast.info({ title: 'Archive 07 applied to the bodice', description: 'Lime peacock cartouche, half-drop repeat.', action: { label: 'Undo', onClick: () => act('Undo pressed') } })}>
            Info toast with action
          </Button>
        </div>
      </Panel>

      <Dialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        eyebrow="Where Ajrakh Meets Kalamkari"
        title="New look"
        description="Start from a garment; you can change everything later."
        footer={
          <>
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={() => setDialogOpen(false)}>
              Create look
            </Button>
          </>
        }
      >
        <div className="grid gap-4">
          <TextField label="Look name" value={name} onValueChange={setName} data-autofocus />
          <Select label="Garment" value="kurta" onChange={() => {}} options={[{ value: 'kurta', label: 'Kurta' }, { value: 'saree', label: 'Saree' }, { value: 'lehenga', label: 'Lehenga' }]} />
        </div>
      </Dialog>

      <Sheet
        open={sheetSide !== null}
        onOpenChange={(open) => !open && setSheetSide(null)}
        side={sheetSide ?? 'right'}
        eyebrow="Front view"
        title="Layers"
        description="Regions, borders and placed motifs."
        footer={<Button onClick={() => setSheetSide(null)}>Close</Button>}
      >
        <ul className="grid gap-1 text-body">
          {['Bodice · Archive 01', 'Cape sleeves · Archive 04', 'Hem border · Kangura', 'Neckline border · Zari line', 'Motif · Eight-point star'].map((row) => (
            <li key={row} className="flex h-9 items-center justify-between rounded-sm px-2 hover:bg-sunken">
              {row}
              <IconButton icon={Lock} label={`Lock ${row}`} size="sm" />
            </li>
          ))}
        </ul>
      </Sheet>
    </div>
  );
}

/** Lab: every overlay of the UI kit (append &theme=dark). */
export default function UiKitOverlaysView() {
  return (
    <UIProviders theme={LAB_THEME}>
      <main className="min-h-dvh bg-app text-ink">
        <header className="border-b border-line px-10 pb-8 pt-10">
          <p className="type-eyebrow text-accent-text">HUES Atelier · UI kit</p>
          <h1 className="type-serif mt-2 text-title text-headline">
            Overlays, <em>layered</em> with care
          </h1>
          <p className="mt-3 max-w-2xl text-lede text-ink-muted">Only the top-most layer answers Escape and outside presses; focus always comes home.</p>
        </header>
        <OverlayLab />
      </main>
    </UIProviders>
  );
}
