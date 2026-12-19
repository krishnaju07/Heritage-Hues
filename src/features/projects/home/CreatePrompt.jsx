import { Link } from 'react-router-dom';
import { CREATE_PATH, SITE_CONTAINER } from '@/components/layout/site';
import { cn } from '@/utils';

/**
 * "Play with the possibilities." then "What will you create?": the one invitation after the
 * hero, in the client's exact words (docs/EXPERIENCE.md §0, client note 14:09), with a single
 * text link into /create.
 */
export function CreatePrompt({ id }) {
  return (
    <section id={id} aria-labelledby="home-create" className="scroll-mt-24 py-20 md:py-32">
      <div className={cn(SITE_CONTAINER, 'grid gap-8 md:grid-cols-12')}>
        <p className="type-eyebrow text-accent-text md:col-span-3 md:pt-4">
          Your design journey starts here
        </p>
        <div className="md:col-span-8 md:col-start-5">
          <p className="type-serif text-title text-headline">
            Play with the <em className="text-primary-text">possibilities.</em>
          </p>
          <h2 id="home-create" className="type-serif mt-6 text-display text-headline">
            What will you <em className="text-primary-text">create?</em>
          </h2>
          <p className="type-serif mt-6 max-w-2xl text-heading italic text-ink-muted">
            A little more indigo? A different motif? Perhaps an unexpected mix of prints?
          </p>
          <p className="mt-6 max-w-prose text-lede text-ink-muted">
            Step into the Atelier. Pick your favourite elements, play with patterns, explore colours
            and turn an existing look into something uniquely yours.
          </p>
          <Link
            to={CREATE_PATH}
            className="type-serif mt-10 inline-flex min-h-11 items-center gap-2 rounded-xs border-b border-ink pb-1 text-heading text-headline transition-colors duration-150 hover:border-primary-text hover:text-primary-text active:opacity-80"
          >
            Start creating <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
