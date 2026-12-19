import { SiteLayout } from '@/components/layout/site';
import { FEATURES } from '@/config/brand.js';
import { NewProjectProvider, useNewProject } from './newProject/NewProjectProvider.jsx';

function SitePageFrame({ title, children }) {
  const { openNewProject } = useNewProject();
  // With the garment studio off the header's "Start creating" is a plain link to /create.
  const onStartDesigning = FEATURES.garmentStudio ? () => openNewProject() : undefined;
  return (
    <SiteLayout title={title} onStartDesigning={onStartDesigning}>
      {children}
    </SiteLayout>
  );
}

/**
 * SiteLayout with the new-design dialog wired in: the header's call to action and any
 * `useNewProject()` call inside the page open it (or /create, with the garment studio off).
 * Every site page renders this.
 *
 * @param {{ title?: string, children: import('react').ReactNode }} props
 */
export function SitePage({ title, children }) {
  return (
    <NewProjectProvider>
      <SitePageFrame title={title}>{children}</SitePageFrame>
    </NewProjectProvider>
  );
}
