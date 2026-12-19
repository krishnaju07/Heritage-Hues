import { FolderOpen, House, RotateCcw } from 'lucide-react';
import { BrandLockup } from '@/components/brand';
import { Button } from '@/components/common';

/**
 * Full-page error for the studio routes: a design that cannot be found (with
 * a way to the saved designs), a load failure (with retry), or a bad
 * /studio/new link (with a way home).
 *
 * @param {object} props
 * @param {'not-found'|'error'|'bad-link'} props.kind
 * @param {string} [props.title]
 * @param {string} [props.message]
 * @param {() => void} [props.onRetry]
 */
export function EditorLoadError({ kind, title, message, onRetry }) {
  const copy = {
    'not-found': {
      title: 'We could not find this design',
      message:
        'It may have been deleted, or it was saved in another browser. Designs live in the browser they were made in.',
    },
    error: {
      title: 'This design did not open',
      message:
        'Something went wrong while reading it from this browser’s storage. Your other designs are safe.',
    },
    'bad-link': {
      title: 'That link does not open a design',
      message: 'Start a new design from the home page.',
    },
  }[kind];

  return (
    <main className="paper-grain grid min-h-dvh place-items-center bg-app px-6 py-12">
      <div className="w-full max-w-lg">
        <BrandLockup size="sm" />
        <p className="type-eyebrow mt-12 text-accent-text">The Atelier</p>
        <h1 className="type-serif mt-3 text-title text-headline">{title ?? copy.title}</h1>
        <p className="mt-4 max-w-[52ch] text-lede text-ink-muted">{message ?? copy.message}</p>
        <div className="mt-8 flex flex-wrap gap-2">
          {kind === 'error' && onRetry ? (
            <Button variant="primary" icon={RotateCcw} onClick={onRetry}>
              Try again
            </Button>
          ) : null}
          {kind !== 'bad-link' ? (
            <Button
              variant={kind === 'error' ? 'secondary' : 'primary'}
              icon={FolderOpen}
              to="/projects"
            >
              Your designs
            </Button>
          ) : null}
          <Button variant={kind === 'bad-link' ? 'primary' : 'ghost'} icon={House} to="/">
            Back to home
          </Button>
        </div>
      </div>
    </main>
  );
}
