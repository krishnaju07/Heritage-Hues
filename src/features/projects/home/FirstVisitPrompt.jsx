import { ArrowRight, Shirt } from 'lucide-react';
import { Button, EmptyState } from '@/components/common';
import { SITE_CONTAINER } from '@/components/layout/site';
import { clsx as cn } from 'clsx';

/**
 * Home's closing block for a first visit (no saved designs yet): what happens next, and one
 * action. Replaced by "Pick up where you left off" once a design exists.
 * @param {{ onStart: () => void }} props
 */
export function FirstVisitPrompt({ onStart }) {
  return (
    <section aria-labelledby="home-first" className="border-t border-line py-16 md:py-20">
      <div className={cn(SITE_CONTAINER)}>
        <EmptyState
          icon={Shirt}
          titleAs="h2"
          title={<span id="home-first">Your designs will live here</span>}
          description="Nothing is saved yet. Start a design and it appears on this page and under Projects, kept in this browser on this device."
          action={
            <Button variant="primary" iconRight={ArrowRight} onClick={onStart}>
              Start your first design
            </Button>
          }
        />
      </div>
    </section>
  );
}
