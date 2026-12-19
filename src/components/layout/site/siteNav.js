import { BRAND } from '@/config/brand.js';

/** Primary site navigation. "Atelier" is the home page, where every design starts. */
export const SITE_NAV = Object.freeze([
  { to: '/', label: BRAND.studio, end: true },
  { to: '/projects', label: 'Projects', end: false },
  { to: '/collections', label: 'Collections', end: false },
]);

/** Shared page gutter and max width, so header, sections and footer line up. */
export const SITE_CONTAINER = 'mx-auto w-full max-w-7xl px-5 sm:px-8 lg:px-12';

/** The visitor flow's question and frame chooser, every "Start creating" goes here. */
export const CREATE_PATH = '/create';
