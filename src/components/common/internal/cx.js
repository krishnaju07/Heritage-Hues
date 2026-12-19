import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/*
 * Class merging that knows the project's design tokens. Default tailwind-merge
 * reads `text-label`, `text-body` … as colours, so `text-label text-ink` would
 * lose the font size, and it does not know the custom shadow scale. This
 * config teaches it the token names from src/styles/index.css.
 * (Requested for src/utils/cn.js; once cn carries this config, cx can re-export it.)
 */
const merge = extendTailwindMerge({
  extend: {
    theme: {
      text: ['micro', 'label', 'body', 'lede', 'heading', 'title', 'display'],
      shadow: ['hairline', 'panel', 'float', 'pop'],
      radius: ['xs', 'sm', 'md', 'lg', 'xl'],
    },
  },
});

/** Merge class names; later utilities win over earlier conflicting ones. */
export function cx(...inputs) {
  return merge(clsx(inputs));
}
