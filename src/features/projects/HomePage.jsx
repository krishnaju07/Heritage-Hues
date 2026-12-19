import { useCallback, useRef, useState } from 'react';
import { SAMPLE_COLLECTION, STUDIO_EXTRAS } from '@/assets/lookbook';
import { BRAND } from '@/config/brand.js';
import { useCollectionStore } from '@/stores';
import { SitePage } from './SitePage.jsx';
import { useNewProject } from './newProject/NewProjectProvider.jsx';
import { HomeHero } from './home/HomeHero.jsx';
import { GarmentStrip } from './home/GarmentStrip.jsx';
import { LookRail } from './home/LookRail.jsx';
import { KeepItSection } from './home/KeepItSection.jsx';
import { PrintArchiveStrip } from './home/PrintArchiveStrip.jsx';
import { RecentDesigns } from './home/RecentDesigns.jsx';
import { FirstVisitPrompt } from './home/FirstVisitPrompt.jsx';
import { AboutNilaya } from './home/AboutNilaya.jsx';
import { useCollectionsLoaded } from './projects/useCollectionsLoaded.js';
import { recentProjects } from './lib/projectList.js';

const LOOKS_ID = 'looks';
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function scrollToElement(element) {
  if (!element) return;
  element.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
}

function HomeContent() {
  const { openNewProject } = useNewProject();
  const { ready } = useCollectionsLoaded();
  const projects = useCollectionStore((s) => s.projects);
  const previewRef = useRef(null);
  const [activeNumber, setActiveNumber] = useState(SAMPLE_COLLECTION.archive[0].number);
  const [autoplay, setAutoplay] = useState(() => !prefersReducedMotion());
  const recent = recentProjects(projects, 4);

  const openAtelier = useCallback(() => openNewProject(), [openNewProject]);
  const tryPrint = useCallback((number) => {
    setActiveNumber(number);
    setAutoplay(false);
    scrollToElement(previewRef.current);
  }, []);

  return (
    <>
      <HomeHero
        collection={SAMPLE_COLLECTION}
        activeNumber={activeNumber}
        onActiveNumberChange={setActiveNumber}
        autoplay={autoplay}
        onAutoplayChange={setAutoplay}
        onOpenAtelier={openAtelier}
        onRemix={() => scrollToElement(document.getElementById(LOOKS_ID))}
        previewRef={previewRef}
      />
      <RecentDesigns projects={recent} total={projects.length} />
      <GarmentStrip />
      <LookRail
        id={LOOKS_ID}
        looks={SAMPLE_COLLECTION.looks}
        collectionSlug={SAMPLE_COLLECTION.slug}
      />
      <KeepItSection archive={SAMPLE_COLLECTION.archive} onStart={openAtelier} />
      <PrintArchiveStrip
        archive={SAMPLE_COLLECTION.archive}
        extras={STUDIO_EXTRAS}
        activeNumber={activeNumber}
        onTry={tryPrint}
      />
      {ready && projects.length === 0 ? <FirstVisitPrompt onStart={openAtelier} /> : null}
      <AboutNilaya />
    </>
  );
}

/** Route "/": the editorial launcher (docs/ARCHITECTURE.md §13). */
export default function HomePage() {
  return (
    <SitePage title={`The ${BRAND.studio}`}>
      <HomeContent />
    </SitePage>
  );
}
