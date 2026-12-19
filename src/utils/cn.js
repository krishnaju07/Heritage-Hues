import { clsx } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

/*
 * Class merging that knows the design tokens in src/styles/index.css. Plain
 * tailwind-merge reads text-label, text-body … as colours (so "text-label
 * text-ink" would lose the size) and does not know the custom shadow and
 * radius scales.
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

/** Merge class names; later Tailwind utilities win over earlier conflicting ones. */
export function cn(...inputs) {
  return merge(clsx(inputs));
}
