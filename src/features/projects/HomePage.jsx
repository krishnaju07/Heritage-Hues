import { useCallback } from 'react';
import { SAMPLE_COLLECTION } from '@/assets/lookbook';
import { BRAND } from '@/config/brand.js';
import { SitePage } from './SitePage.jsx';
import { HomeHero } from './home/HomeHero.jsx';
import { CreatePrompt } from './home/CreatePrompt.jsx';
import { AboutNilaya } from './home/AboutNilaya.jsx';

const CREATE_ID = 'create';
const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Route "/": the client's minimal editorial Home (docs/EXPERIENCE.md §0): the hero slideshow of
 * the ten looks, then "Play with the possibilities. / What will you create?" before Start creating,
 * and a short Nilaya note. The looks rail was removed: it repeated the hero slideshow (client, 14:08).
 */
function HomeContent() {
  const playWithLooks = useCallback(() => {
    document
      .getElementById(CREATE_ID)
      ?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  }, []);

  return (
    <>
      <HomeHero collection={SAMPLE_COLLECTION} onPlay={playWithLooks} />
      <CreatePrompt id={CREATE_ID} />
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
