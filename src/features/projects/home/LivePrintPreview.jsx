import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { IconButton, Select } from '@/components/common';
import { ProjectPreview } from '@/components/preview';
import { usePrefersReducedMotion } from '@/hooks';
import { getGarment } from '@/assets/garments';
import { useLiveDesign } from './useLiveDesign.js';

const CYCLE_MS = 3600;
const GARMENT_CHOICES = ['kurta', 'maxi-dress', 'blouse'];

/**
 * The Home hero's live garment: a real engine render of a garment dressed in one Print
 * Archive preset, stepping through the archive on its own (pausable, and paused for reduced
 * motion until asked, and while the pointer or focus is inside). Visitors can switch garment
 * and print.
 *
 * @param {object} props
 * @param {Array<{ number: string, name: string, printPresetId: string }>} props.archive
 * @param {string} props.activeNumber
 * @param {(n: string) => void} props.onActiveNumberChange
 * @param {boolean} props.autoplay
 * @param {(on: boolean) => void} props.onAutoplayChange
 */
export function LivePrintPreview({
  archive,
  activeNumber,
  onActiveNumberChange,
  autoplay,
  onAutoplayChange,
}) {
  const reducedMotion = usePrefersReducedMotion();
  const [garmentId, setGarmentId] = useState(GARMENT_CHOICES[0]);
  const [hovered, setHovered] = useState(false);
  const index = Math.max(
    0,
    archive.findIndex((p) => p.number === activeNumber),
  );
  const pattern = archive[index];
  const project = useLiveDesign(garmentId, pattern?.printPresetId ?? null);
  const playing = autoplay;

  const step = (delta) => {
    const next = archive[(index + delta + archive.length) % archive.length];
    onActiveNumberChange(next.number);
  };

  useEffect(() => {
    if (!playing || hovered || archive.length < 2) return undefined;
    const timer = window.setTimeout(() => {
      const next = archive[(index + 1) % archive.length];
      onActiveNumberChange(next.number);
    }, CYCLE_MS);
    return () => window.clearTimeout(timer);
  }, [playing, hovered, index, archive, onActiveNumberChange]);

  const garmentOptions = GARMENT_CHOICES.map((id) => ({
    value: id,
    label: getGarment(id)?.name ?? id,
  }));

  return (
    <section
      aria-label="Live garment preview"
      className="rounded-lg border border-line bg-surface p-4 shadow-panel"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHovered(false);
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="type-eyebrow text-ink-subtle">Live in the Atelier</p>
        <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
      </div>
      <div className="mt-3 overflow-hidden rounded-md bg-workspace">
        {project ? (
          <ProjectPreview
            project={project}
            view="front"
            width={300}
            className="scale-115 bg-transparent"
          />
        ) : null}
      </div>
      <div className="mt-4 min-h-12" aria-live="polite" aria-atomic="true">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={`${garmentId}-${pattern?.number}`}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.1 : 0.2 }}
          >
            <span className="type-serif block text-lede">Pattern {pattern?.number}</span>
            <span className="block text-label text-ink-muted">{pattern?.name}</span>
          </motion.p>
        </AnimatePresence>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-3">
        <div className="flex items-center">
          <IconButton
            icon={ChevronLeft}
            size="sm"
            label="Previous print"
            onClick={() => step(-1)}
          />
          <IconButton
            icon={playing ? Pause : Play}
            size="sm"
            label={playing ? 'Pause the print cycle' : 'Play the print cycle'}
            onClick={() => onAutoplayChange(!autoplay)}
          />
          <IconButton icon={ChevronRight} size="sm" label="Next print" onClick={() => step(1)} />
        </div>
        <span className="text-label text-ink-subtle tabular" aria-hidden="true">
          {index + 1} / {archive.length}
        </span>
      </div>
      <Select
        className="mt-3"
        label="Garment"
        labelHidden
        size="sm"
        options={garmentOptions}
        value={garmentId}
        onChange={setGarmentId}
      />
    </section>
  );
}
