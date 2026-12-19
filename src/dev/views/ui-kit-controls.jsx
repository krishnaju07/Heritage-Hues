import { useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { ArrowUpRight, Copy, Download, Grid3x3, Hand, MousePointer2, Redo2, Search, Sparkles, Trash2, Undo2 } from 'lucide-react';
import {
  AngleDial,
  Button,
  Checkbox,
  ColorField,
  ColorPicker,
  Field,
  IconButton,
  NumberField,
  SearchField,
  SegmentedControl,
  Select,
  Slider,
  Switch,
  TextArea,
  TextField,
  UIProviders,
} from '@/components/common';
import { BLEND_MODES, LIMITS, REPEAT_TYPES } from '@/constants';
import { FABRIC_SWATCHES, PALETTES } from '@/assets/palettes';
import { MOTIFS } from '@/assets/motifs';

const LAB_THEME = new URLSearchParams(window.location.search).get('theme') === 'dark' ? 'dark' : 'light';
const LOOK_PALETTE = PALETTES[0].colors;
const REPEAT_OPTIONS = REPEAT_TYPES.map((repeat) => ({ value: repeat.id, label: repeat.label }));
const BLEND_OPTIONS = [
  { label: 'Common', options: BLEND_MODES.slice(0, 3).map((mode) => ({ value: mode.id, label: mode.label })) },
  { label: 'Contrast', options: BLEND_MODES.slice(3).map((mode) => ({ value: mode.id, label: mode.label })) },
];
const MOTIF_OPTIONS = ['ajrakh', 'kalamkari', 'floral', 'paisley', 'geometric']
  .map((category) => ({
    label: category.charAt(0).toUpperCase() + category.slice(1),
    options: MOTIFS.filter((motif) => motif.category === category).map((motif) => ({ value: motif.id, label: motif.name })),
  }))
  .filter((group) => group.options.length > 0);

function Section({ eyebrow, title, children, className }) {
  return (
    <section className={`bg-surface p-6 ${className ?? ''}`}>
      <p className="type-eyebrow text-accent-text">{eyebrow}</p>
      <h2 className="type-serif mt-1 text-heading text-headline">{title}</h2>
      <div className="mt-5 grid gap-5">{children}</div>
    </section>
  );
}

function Row({ label, children }) {
  return (
    <div className="grid gap-2">
      <p className="text-micro font-medium uppercase tracking-[0.12em] text-ink-subtle">{label}</p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

function ButtonsSection() {
  const [tool, setTool] = useState('select');
  const [grid, setGrid] = useState(true);
  return (
    <Section eyebrow="01 · Actions" title="Buttons">
      <Row label="Variants">
        <Button variant="primary" icon={Download}>Export keepsake</Button>
        <Button variant="gold" icon={Sparkles}>Remix this look</Button>
        <Button>Duplicate</Button>
        <Button variant="ghost">Cancel</Button>
        <Button variant="danger" icon={Trash2}>Delete look</Button>
      </Row>
      <Row label="Sizes">
        <Button size="sm" variant="primary">Small</Button>
        <Button size="md" variant="primary">Medium</Button>
        <Button size="lg" variant="primary" iconRight={ArrowUpRight}>Start designing</Button>
      </Row>
      <Row label="Loading · disabled · links">
        <Button variant="primary" loading>Saving</Button>
        <Button variant="primary" loading loadingLabel="Exporting…">Export</Button>
        <Button disabled icon={Copy}>Disabled</Button>
        <Button to="/collections" variant="ghost">Router link</Button>
        <Button href="https://example.com" target="_blank" variant="secondary" iconRight={ArrowUpRight}>External</Button>
      </Row>
      <Row label="Icon buttons (toolbar)">
        <div className="flex items-center gap-1 rounded-lg border border-line bg-raised p-1 shadow-float">
          <IconButton icon={MousePointer2} label="Select" shortcut="v" active={tool === 'select'} onClick={() => setTool('select')} />
          <IconButton icon={Hand} label="Hand" shortcut="h" active={tool === 'hand'} onClick={() => setTool('hand')} />
          <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
          <IconButton icon={Undo2} label="Undo" shortcut="mod+z" />
          <IconButton icon={Redo2} label="Redo" shortcut="mod+shift+z" disabled />
          <IconButton icon={Grid3x3} label="Show grid" shortcut="g" active={grid} onClick={() => setGrid((v) => !v)} />
          <IconButton icon={Trash2} label="Delete" variant="danger" shortcut="delete" />
          <IconButton icon={Download} label="Exporting" loading />
        </div>
        <IconButton icon={Copy} label="Duplicate" variant="secondary" size="sm" />
        <IconButton icon={Sparkles} label="Remix" variant="primary" size="lg" />
      </Row>
    </Section>
  );
}

function SlidersSection() {
  const [size, setSize] = useState(LIMITS.printSize.default);
  const [spacing, setSpacing] = useState(LIMITS.printSpacing.default);
  const [opacity, setOpacity] = useState(0.85);
  const [offset, setOffset] = useState(-120);
  const [angle, setAngle] = useState(15);
  const [rotation, setRotation] = useState(-45);
  const [box, setBox] = useState({ x: 600, y: 742, w: 160, h: 160 });
  const [gesture, setGesture] = useState('idle');
  return (
    <Section eyebrow="02 · Values" title="Sliders, numbers, angles">
      <Slider
        label="Motif scale"
        value={size}
        {...LIMITS.printSize}
        unit="px"
        resetValue={LIMITS.printSize.default}
        onChange={setSize}
        onChangeStart={() => setGesture('dragging')}
        onChangeEnd={() => setGesture('committed')}
        description={`Gesture: ${gesture}. Double-click the track to reset.`}
      />
      <Slider label="Spacing" value={spacing} {...LIMITS.printSpacing} unit="px" onChange={setSpacing} />
      <Slider label="Opacity" value={opacity} min={0} max={1} step={0.01} unit="%" format={(v) => String(Math.round(v * 100))} parse={(t) => Number(t) / 100} onChange={setOpacity} />
      <Slider label="Pattern offset" value={offset} {...LIMITS.printOffset} unit="px" onChange={setOffset} />
      <Slider label="Locked by preset" value={40} disabled onChange={() => {}} />
      <div className="grid grid-cols-2 gap-2">
        <NumberField label="X" aria-label="Position X" value={box.x} onChange={(x) => setBox((b) => ({ ...b, x }))} />
        <NumberField label="Y" aria-label="Position Y" value={box.y} onChange={(y) => setBox((b) => ({ ...b, y }))} />
        <NumberField label="W" aria-label="Width" value={box.w} min={8} max={1200} onChange={(w) => setBox((b) => ({ ...b, w }))} unit="px" />
        <NumberField label="H" aria-label="Height" value={box.h} min={8} max={1200} onChange={(h) => setBox((b) => ({ ...b, h }))} unit="px" disabled />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <AngleDial label="Pattern angle" value={angle} {...LIMITS.printAngle} onChange={setAngle} />
        <AngleDial label="Motif rotation" value={rotation} onChange={setRotation} />
      </div>
    </Section>
  );
}

function ColourSection() {
  const [base, setBase] = useState(LOOK_PALETTE[0]);
  const [ground, setGround] = useState(null);
  const [ink, setInk] = useState('#e9b84f');
  return (
    <Section eyebrow="03 · Colour" title="Colour fields and picker">
      <div className="grid grid-cols-2 gap-3">
        <ColorField label="Base dye" value={base} onChange={setBase} swatches={LOOK_PALETTE} swatchesLabel={PALETTES[0].name} />
        <ColorField label="Border ground" value={ground} onChange={setGround} swatches={FABRIC_SWATCHES.slice(0, 10)} allowNone />
        <ColorField label="Ink" value={ink} onChange={setInk} error={ink === '#ffffff' ? 'Pure white disappears on ivory.' : undefined} />
        <ColorField label="Locked" value="#3d5c9e" onChange={() => {}} disabled />
      </div>
      <div className="rounded-md border border-line bg-raised p-3 shadow-panel">
        <ColorPicker value={base} onChange={setBase} swatches={LOOK_PALETTE} swatchesLabel="The Pink Cape" />
      </div>
    </Section>
  );
}

function ChoiceSection() {
  const [repeat, setRepeat] = useState('half-drop');
  const [blend, setBlend] = useState('multiply');
  const [motif, setMotif] = useState(MOTIF_OPTIONS[0]?.options[0]?.value ?? null);
  const [view, setView] = useState('front');
  const [mode, setMode] = useState('grid');
  const [border, setBorder] = useState(true);
  const [snap, setSnap] = useState(false);
  const [layers, setLayers] = useState({ prints: true, borders: false });
  const some = layers.prints !== layers.borders ? 'indeterminate' : layers.prints;
  return (
    <Section eyebrow="04 · Choices" title="Select, segments, toggles">
      <div className="grid grid-cols-2 gap-3">
        <Select label="Repeat" value={repeat} options={REPEAT_OPTIONS} onChange={setRepeat} />
        <Select label="Blend" value={blend} options={BLEND_OPTIONS} onChange={setBlend} />
        <Select label="Motif" value={motif} options={MOTIF_OPTIONS} onChange={setMotif} searchable description="Searchable, grouped by craft." />
        <Select label="Season" value={null} options={[{ value: 'ss', label: 'Spring / Summer' }]} onChange={() => {}} placeholder="Choose a season" error="Pick a season for the lookbook." />
      </div>
      <Select label="Unavailable" value="grid" options={REPEAT_OPTIONS} onChange={() => {}} disabled />
      <Field label="View">
        <SegmentedControl value={view} onChange={setView} options={[{ value: 'front', label: 'Front' }, { value: 'back', label: 'Back' }]} />
      </Field>
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl
          label="Repeat layout"
          value={mode}
          onChange={setMode}
          size="md"
          options={[
            { value: 'grid', label: 'Grid' },
            { value: 'half-drop', label: 'Half-drop' },
            { value: 'brick', label: 'Brick' },
            { value: 'mirror', label: 'Mirror', disabled: true },
          ]}
        />
        <SegmentedControl label="Disabled" value="a" onChange={() => {}} disabled options={[{ value: 'a', label: 'On' }, { value: 'b', label: 'Off' }]} />
      </div>
      <div className="grid gap-1">
        <Switch label="Show border" description="Hem, cuffs and neckline." checked={border} onCheckedChange={setBorder} />
        <Switch label="Snap to grid" checked={snap} onCheckedChange={setSnap} />
        <Switch label="Fabric sheen (needs silk)" checked={false} onCheckedChange={() => {}} disabled />
      </div>
      <div className="grid gap-0.5">
        <Checkbox label="All layers visible" checked={some} onCheckedChange={(next) => setLayers({ prints: next, borders: next })} />
        <div className="pl-6">
          <Checkbox label="Prints" checked={layers.prints} onCheckedChange={(prints) => setLayers((l) => ({ ...l, prints }))} />
          <Checkbox label="Borders" description="Kangura band on the hem." checked={layers.borders} onCheckedChange={(borders) => setLayers((l) => ({ ...l, borders }))} />
        </div>
        <Checkbox label="Archived (read only)" checked disabled onCheckedChange={() => {}} />
      </div>
    </Section>
  );
}

function TextSection() {
  const [name, setName] = useState('The Pink Cape');
  const [description, setDescription] = useState('A contemporary interpretation of traditional Ajrakh, featuring a hand-block printed silk wrap bodice with fluid, floor-length cape sleeves.');
  const [query, setQuery] = useState('paisley');
  return (
    <Section eyebrow="05 · Text" title="Fields">
      <TextField label="Look name" value={name} onValueChange={setName} maxLength={80} required description={`${name.length} / 80`} />
      <TextField label="Designer" icon={Sparkles} placeholder="Designed by …" />
      <TextField label="Collection slug" value="where ajrakh" onChange={() => {}} error="Use letters, numbers and dashes only." />
      <TextField label="Garment" value="Kurta" disabled onChange={() => {}} />
      <TextArea label="Description" value={description} onValueChange={setDescription} minRows={2} maxRows={6} />
      <SearchField label="Search motifs" placeholder="Search motifs, e.g. lotus" value={query} onChange={setQuery} />
      <TextField aria-label="Size" size="md" icon={Search} suffix="px" defaultValue="72" />
    </Section>
  );
}

/** Lab: every form control of the UI kit in its states (append &theme=dark). */
export default function UiKitControlsView() {
  return (
    <UIProviders theme={LAB_THEME}>
      <MemoryRouter>
        <main className="min-h-dvh bg-app text-ink">
          <header className="flex flex-wrap items-end justify-between gap-6 border-b border-line px-10 pb-8 pt-10">
            <div>
              <p className="type-eyebrow text-accent-text">HUES Atelier · UI kit</p>
              <h1 className="type-serif mt-2 text-title text-headline">
                Controls, <em>quietly</em> precise
              </h1>
              <p className="mt-3 max-w-2xl text-lede text-ink-muted">Every form control in every state: hover, focus, active, disabled and loading. Theme: {LAB_THEME}.</p>
            </div>
          </header>
          <div className="grid gap-px bg-line lg:grid-cols-2 2xl:grid-cols-3">
            <ButtonsSection />
            <SlidersSection />
            <ColourSection />
            <ChoiceSection />
            <TextSection />
          </div>
        </main>
      </MemoryRouter>
    </UIProviders>
  );
}
