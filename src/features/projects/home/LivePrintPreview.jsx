import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Pause, Play } from 'lucide-react';
import { IconButton } from '@/components/common';
import { ProjectPreview } from '@/components/preview';
import { usePrefersReducedMotion } from '@/hooks';
import { getGarment } from '@/assets/garments';
import { GarmentChips } from './GarmentChips.jsx';
import { useLiveDesign } from './useLiveDesign.js';

const CYCLE_MS = 3600;
const GARMENT_CHOICES = ['kurta', 'maxi-dress', 'blouse'];
const GARMENT_OPTIONS = GARMENT_CHOICES.map((id) => ({
  value: id,
  label: getGarment(id)?.name ?? id,
}));

/**
 * The Home hero's live garment, set as a plate inset beside the cover text: a real engine render
 * of a garment dressed in one Print Archive preset, stepping through the archive on its own
 * (pausable, paused for reduced motion until asked, and while the pointer or focus is inside).
 * Visitors can switch garment and print.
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

  const step = (delta) => {
    const next = archive[(index + delta + archive.length) % archive.length];
    onActiveNumberChange(next.number);
  };

  useEffect(() => {
    if (!autoplay || hovered || archive.length < 2) return undefined;
    const timer = window.setTimeout(() => {
      const next = archive[(index + 1) % archive.length];
      onActiveNumberChange(next.number);
    }, CYCLE_MS);
    return () => window.clearTimeout(timer);
  }, [autoplay, hovered, index, archive, onActiveNumberChange]);

  return (
    <section
      aria-label="Live garment preview"
      className="grid gap-3"
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setHovered(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHovered(false);
      }}
    >
      <div className="flex items-center gap-3">
        <p className="type-eyebrow shrink-0 text-ink-subtle">Live in the Atelier</p>
        <span aria-hidden="true" className="h-px flex-1 bg-line" />
      </div>
      <div className="overflow-hidden rounded-xs border border-line bg-workspace">
        {project ? (
          <ProjectPreview
            project={project}
            view="front"
            width={300}
            className="scale-115 bg-transparent"
          />
        ) : null}
      </div>
      <div className="min-h-12" aria-live="polite" aria-atomic="true">
        <AnimatePresence mode="wait" initial={false}>
          <motion.p
            key={`${garmentId}-${pattern?.number}`}
            initial={{ opacity: 0, y: reducedMotion ? 0 : 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.1 : 0.2 }}
          >
            <span className="type-serif block text-lede">Pattern {pattern?.number}</span>
            <span className="block text-label text-ink-muted">{pattern?.name}</span>
          </motion.p>
        </AnimatePresence>
      </div>
      <div className="flex items-center justify-between gap-2 border-y border-line py-1">
        <div className="-ml-1 flex items-center">
          <IconButton
            icon={ChevronLeft}
            size="sm"
            label="Previous print"
            onClick={() => step(-1)}
          />
          <IconButton
            icon={autoplay ? Pause : Play}
            size="sm"
            label={autoplay ? 'Pause the print cycle' : 'Play the print cycle'}
            onClick={() => onAutoplayChange(!autoplay)}
          />
          <IconButton icon={ChevronRight} size="sm" label="Next print" onClick={() => step(1)} />
        </div>
        <span className="text-label text-ink-subtle tabular" aria-hidden="true">
          {index + 1} / {archive.length}
        </span>
      </div>
      <GarmentChips
        legend="Garment"
        options={GARMENT_OPTIONS}
        value={garmentId}
        onChange={setGarmentId}
      />
    </section>
  );
}
