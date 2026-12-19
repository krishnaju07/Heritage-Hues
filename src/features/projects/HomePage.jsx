import { useCallback } from 'react';
import { SAMPLE_COLLECTION } from '@/assets/lookbook';
import { BRAND } from '@/config/brand.js';
import { SitePage } from './SitePage.jsx';
import { HomeHero } from './home/HomeHero.jsx';
import { LookRail } from './home/LookRail.jsx';
import { CreatePrompt } from './home/CreatePrompt.jsx';
import { AboutNilaya } from './home/AboutNilaya.jsx';

const LOOKS_ID = 'looks';
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Route "/": the client's minimal editorial Home (docs/EXPERIENCE.md §0): the hero slideshow of
 * the ten looks, "Play with the possibilities", "What will you create?" and a short Nilaya note.
 */
function HomeContent() {
  const playWithLooks = useCallback(() => {
    document
      .getElementById(LOOKS_ID)
      ?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }, []);

  return (
    <>
      <HomeHero collection={SAMPLE_COLLECTION} onPlay={playWithLooks} />
      <LookRail
        id={LOOKS_ID}
        looks={SAMPLE_COLLECTION.looks}
        collectionSlug={SAMPLE_COLLECTION.slug}
      />
      <CreatePrompt />
      <AboutNilaya />
    </>
  );
}

export default function HomePage() {
  return (
    <SitePage title={`The ${BRAND.studio}`}>
      <HomeContent />
    </SitePage>
  );
}
