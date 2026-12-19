/*
 * Visitor experience (docs/EXPERIENCE.md §0, §1). The route page is the default export of
 * ./ExperiencePage.jsx; this barrel holds the URL helpers other features link with.
 */
export {
  EXPERIENCE_PATH,
  LOOKBOOK_PATH,
  LOOK_PARAM,
  PRINT_PARAM,
  STEP_PARAM,
  buildCreateUrl,
  buildFrameChooserUrl,
  buildFrameStudioUrl,
  cleanLookNumber,
  cleanPrintId,
  entryStep,
  readExperienceParams,
} from './lib/experienceUrls.js';
export { buildFrameChoices, groupFrameChoices } from './lib/frameChoices.js';
export { SLIDE_MS, STEPS, createSlideshowState, isAutoAdvancing, slideshowReducer } from './lib/slideshowState.js';
export { buildSlides } from './lib/slides.js';
