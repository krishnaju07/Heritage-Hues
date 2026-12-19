import { SiteLayout } from '@/components/layout/site';
import { NewProjectProvider, useNewProject } from './newProject/NewProjectProvider.jsx';

function SitePageFrame({ title, children }) {
  const { openNewProject } = useNewProject();
  return (
    <SiteLayout title={title} onStartDesigning={() => openNewProject()}>
      {children}
    </SiteLayout>
  );
}

/**
 * SiteLayout with the new-design dialog wired in: the header's "Start designing" and any
 * `useNewProject()` call inside the page open it. Every site page renders this.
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
