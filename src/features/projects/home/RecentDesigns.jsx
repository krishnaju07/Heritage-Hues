import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/common';
import { SITE_CONTAINER } from '@/components/layout/site';
import { clsx as cn } from 'clsx';
import { ProjectTile } from '../projects/ProjectTile.jsx';

/**
 * "Pick up where you left off": the latest saved designs, with a link to all of them.
 * Renders nothing when there are none (Home shows its own first-visit prompt instead).
 *
 * @param {{ projects: Array<object>, total: number }} props   most recent ProjectMeta first
 */
export function RecentDesigns({ projects, total }) {
  if (!projects.length) return null;
  return (
    <section aria-labelledby="home-recent" className="border-b border-line py-14 md:py-16">
      <div className={cn(SITE_CONTAINER)}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="type-eyebrow text-ink-subtle">On this device</p>
            <h2 id="home-recent" className="type-serif mt-3 text-title text-headline">
              Pick up where you <em>left off</em>
            </h2>
          </div>
          <Button variant="ghost" iconRight={ArrowRight} to="/projects">
            All projects ({total})
          </Button>
        </div>
        <ul className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-4">
          {projects.map((project) => (
            <li key={project.id} className="min-w-0">
              <ProjectTile project={project} />
            </li>
          ))}
        </ul>
        <p className="mt-6 text-label text-ink-subtle">
          Designs are kept in this browser.{' '}
          <Link to="/projects" className="text-primary-text underline underline-offset-2">
            Manage them
          </Link>{' '}
          on the Projects page.
        </p>
      </div>
    </section>
  );
}
