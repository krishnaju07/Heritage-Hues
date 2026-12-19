import { useEffect, useState } from 'react';
import { FolderOpen, ImagePlus, Layers, Palette, Shirt, Sparkles } from 'lucide-react';
import {
  Badge,
  Button,
  Divider,
  EmptyState,
  Kbd,
  ProgressBar,
  Reveal,
  Skeleton,
  Spinner,
  Stagger,
  Tab,
  TabList,
  TabPanel,
  Tabs,
  Thumb,
  UIProviders,
  VisuallyHidden,
} from '@/components/common';
import { SAMPLE_COLLECTION } from '@/assets/lookbook';

const LAB_THEME = new URLSearchParams(window.location.search).get('theme') === 'dark' ? 'dark' : 'light';
const ARCHIVE = SAMPLE_COLLECTION.archive;

function Section({ eyebrow, title, children, className = '' }) {
  return (
    <section className={`bg-surface p-6 ${className}`}>
      <p className="type-eyebrow text-accent-text">{eyebrow}</p>
      <h2 className="type-serif mt-1 text-heading text-headline">{title}</h2>
      <div className="mt-5 grid gap-5">{children}</div>
    </section>
  );
}

function ArchiveThumbs() {
  const [selected, setSelected] = useState(ARCHIVE[3]?.number ?? '04');
  return (
    <Section eyebrow="01 · Library" title="Thumbs — The Print Archive" className="lg:col-span-2">
      <div className="grid grid-cols-3 gap-4 sm:grid-cols-5">
        {ARCHIVE.map((pattern) => (
          <Thumb
            key={pattern.number}
            label={`Pattern ${pattern.number} — ${pattern.name}`}
            src={pattern.image.src}
            selected={selected === pattern.number}
            onClick={() => setSelected(pattern.number)}
            badge={<Badge tone="neutral" className="bg-raised/90">{pattern.number}</Badge>}
          />
        ))}
      </div>
      <div className="grid grid-cols-4 gap-4 sm:grid-cols-6">
        {ARCHIVE.slice(0, 5).map((pattern) => (
          <Thumb key={pattern.number} label={pattern.name} src={pattern.image.src} showLabel="below" aspect="portrait" />
        ))}
        <Thumb label="Disabled tile" src={ARCHIVE[5]?.image.src} showLabel="below" aspect="portrait" disabled />
      </div>
    </Section>
  );
}

function TabsSection() {
  const [tab, setTab] = useState('prints');
  const [mode, setMode] = useState('properties');
  return (
    <Section eyebrow="02 · Navigation" title="Tabs">
      <Tabs value={tab} onValueChange={setTab}>
        <TabList aria-label="Library">
          <Tab value="garments" icon={Shirt}>Garments</Tab>
          <Tab value="prints" icon={Palette}>Prints</Tab>
          <Tab value="borders" icon={Layers}>Borders</Tab>
          <Tab value="uploads" icon={ImagePlus} badge={<Badge tone="accent">3</Badge>}>Uploads</Tab>
          <Tab value="archived" disabled>Archived</Tab>
        </TabList>
        <TabPanel value="garments" className="pt-4 text-body text-ink-muted">Ten technical flats, from saree to jumpsuit.</TabPanel>
        <TabPanel value="prints" className="pt-4 text-body text-ink-muted">Print Archive 01–10 plus studio presets.</TabPanel>
        <TabPanel value="borders" className="pt-4 text-body text-ink-muted">Ajrakh kangura, Kalamkari vine, zari lines.</TabPanel>
        <TabPanel value="uploads" className="pt-4 text-body text-ink-muted">Your PNG, JPG and SVG artwork.</TabPanel>
      </Tabs>
      <Tabs label="Inspector view" value={mode} onValueChange={setMode} size="sm" fullWidth items={[{ value: 'properties', label: 'Properties' }, { value: 'layers', label: 'Layers' }]}>
        <p className="pt-3 text-label text-ink-subtle">Data-driven form: {mode}</p>
      </Tabs>
    </Section>
  );
}

function StatusSection() {
  const [progress, setProgress] = useState(0.18);
  useEffect(() => {
    const timer = setInterval(() => setProgress((p) => (p >= 1 ? 0.05 : Math.min(1, p + 0.07))), 600);
    return () => clearInterval(timer);
  }, []);
  return (
    <Section eyebrow="03 · Status" title="Badges, keys, progress">
      <div className="flex flex-wrap items-center gap-2">
        <Badge>Draft</Badge>
        <Badge tone="primary">Selected</Badge>
        <Badge tone="accent" caps>Spring / Summer</Badge>
        <Badge tone="success" icon={Sparkles}>Saved</Badge>
        <Badge tone="warning">Large export</Badge>
        <Badge tone="danger" variant="outline">Upload failed</Badge>
        <Badge tone="accent" variant="outline" size="md" caps>Look 01</Badge>
      </div>
      <div className="flex flex-wrap items-center gap-3 text-label text-ink-muted">
        <span className="flex items-center gap-1.5">Undo <Kbd combo="mod+z" /></span>
        <span className="flex items-center gap-1.5">Redo <Kbd combo="mod+shift+z" /></span>
        <span className="flex items-center gap-1.5">Bring forward <Kbd combo="mod+]" /></span>
        <span className="flex items-center gap-1.5">Shortcuts <Kbd combo="?" /></span>
        <span className="flex items-center gap-1.5">Pan <Kbd>Space</Kbd></span>
      </div>
      <Divider />
      <ProgressBar label="Rendering A4 art print" value={progress} showValue />
      <ProgressBar label="Preparing fabric texture" value={null} />
      <ProgressBar label="Upload" value={0.62} size="md" hideLabel showValue />
      <div className="flex items-center gap-4 text-ink-muted">
        <Spinner size="xs" />
        <Spinner size="sm" />
        <Spinner size="md" />
        <Spinner size="lg" label="Loading looks" />
        <Spinner size="xl" className="text-primary-text" />
        <VisuallyHidden>Spinners above are decorative except the labelled one.</VisuallyHidden>
      </div>
      <Divider label="Fabric" />
    </Section>
  );
}

function LoadingSection() {
  return (
    <Section eyebrow="04 · Waiting" title="Skeletons">
      <div className="grid grid-cols-3 gap-3" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div key={i} className="grid gap-2">
            <Skeleton className="aspect-[4/5] w-full" />
            <Skeleton shape="text" className="w-2/3" />
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <Skeleton shape="circle" className="size-10" />
        <Skeleton shape="text" lines={3} className="flex-1" />
      </div>
    </Section>
  );
}

function EmptySection() {
  return (
    <Section eyebrow="05 · Nothing yet" title="Empty states">
      <div className="grid gap-px overflow-hidden rounded-md border border-line bg-line sm:grid-cols-2">
        <EmptyState
          className="bg-surface"
          icon={FolderOpen}
          title="No collections yet"
          description="Group looks into a collection to present them as an editorial lookbook."
          action={<Button variant="primary" size="sm">New collection</Button>}
        />
        <EmptyState
          className="bg-surface"
          size="sm"
          icon={ImagePlus}
          title="No uploads"
          description="Drop PNG, JPG or SVG motifs here."
          action={<Button size="sm">Choose files</Button>}
        />
      </div>
    </Section>
  );
}

function MotionSection() {
  const [run, setRun] = useState(0);
  return (
    <Section eyebrow="06 · Motion" title="Reveal and stagger">
      <Button size="sm" onClick={() => setRun((n) => n + 1)} className="justify-self-start">
        Replay
      </Button>
      <Reveal key={`reveal-${run}`} className="rounded-md border border-line bg-raised p-4">
        <p className="type-serif text-lede text-headline">
          Where <em>Ajrakh</em> meets Kalamkari
        </p>
        <p className="mt-1 text-label text-ink-muted">Sacred geometry and hand-drawn lore.</p>
      </Reveal>
      <Stagger key={`stagger-${run}`} className="grid grid-cols-5 gap-2">
        {ARCHIVE.slice(0, 5).map((pattern) => (
          <img key={pattern.number} src={pattern.image.src} alt={pattern.name} className="aspect-square w-full rounded-sm object-cover" />
        ))}
      </Stagger>
    </Section>
  );
}

/** Lab: display components of the UI kit (append &theme=dark). */
export default function UiKitDisplayView() {
  return (
    <UIProviders theme={LAB_THEME}>
      <main className="min-h-dvh bg-app text-ink">
        <header className="border-b border-line px-10 pb-8 pt-10">
          <p className="type-eyebrow text-accent-text">HUES Atelier · UI kit</p>
          <h1 className="type-serif mt-2 text-title text-headline">
            Display, <em>as on the page</em>
          </h1>
        </header>
        <div className="grid gap-px bg-line lg:grid-cols-2">
          <ArchiveThumbs />
          <TabsSection />
          <StatusSection />
          <LoadingSection />
          <EmptySection />
          <MotionSection className="lg:col-span-2" />
        </div>
      </main>
    </UIProviders>
  );
}
