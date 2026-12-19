/*
 * Visitor experience (docs/EXPERIENCE.md §1). The route page is the default export of
 * ./ExperiencePage.jsx; this barrel holds the URL helpers other features link with.
 */
export {
  FRAMES_STEP,
  LOOKBOOK_PATH,
  PRINT_PARAM,
  STEP_PARAM,
  buildFrameChooserUrl,
  buildFrameStudioUrl,
  cleanPrintId,
  readExperienceParams,
} from './lib/experienceUrls.js';
export { buildFrameChoices, groupFrameChoices } from './lib/frameChoices.js';
export { SLIDE_MS, STEPS, createSlideshowState, isAutoAdvancing, slideshowReducer } from './lib/slideshowState.js';
export { buildSlides } from './lib/slides.js';
