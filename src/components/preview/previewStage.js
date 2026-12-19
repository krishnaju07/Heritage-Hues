/*
 * The stage a preview hangs the garment on. Thumbnails and plates follow the
 * theme: in the dark theme a design on the default ivory stage is shown on the
 * charcoal studio stage, so a page of designs does not glare. A stage the
 * designer picked is kept, and exports always use the design's own stage
 * (they never come through here).
 */
import { STAGE_BACKGROUNDS } from '@/constants';

const DEFAULT_STAGE = STAGE_BACKGROUNDS[0]?.id ?? 'ivory';
const THEME_STAGE = Object.freeze({ dark: 'charcoal' });

/**
 * @param {object|null} project
 * @param {{ theme: 'light' | 'dark', stage?: 'theme' | 'design' }} options
 *   stage: 'theme' follows the theme as above; 'design' always shows the design's own stage
 * @returns {object|null} the project to render (the same object when nothing changes)
 */
export function projectForPreview(project, { theme, stage = 'theme' }) {
  if (!project || stage !== 'theme') return project;
  const themed = THEME_STAGE[theme];
  if (!themed || !STAGE_BACKGROUNDS.some((entry) => entry.id === themed)) return project;
  const current = project.stage?.background ?? DEFAULT_STAGE;
  if (current !== DEFAULT_STAGE) return project;
  return { ...project, stage: { ...project.stage, background: themed } };
}
