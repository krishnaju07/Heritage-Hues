import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import RootLayout from './RootLayout.jsx';
import RouteError from './RouteError.jsx';

/** Page modules by route; each default-exports its page (docs/ARCHITECTURE.md §13). */
const PAGES = {
  home: () => import('@/features/projects/HomePage.jsx'),
  create: () => import('@/features/experience/ExperiencePage.jsx'),
  projects: () => import('@/features/projects/ProjectsPage.jsx'),
  newProject: () => import('@/features/editor/NewProjectRoute.jsx'),
  editor: () => import('@/features/editor/EditorPage.jsx'),
  collections: () => import('@/features/collections/CollectionsPage.jsx'),
  collection: () => import('@/features/collections/CollectionPage.jsx'),
  notFound: () => import('@/features/projects/NotFoundPage.jsx'),
};

const page = (loader) => {
  const Page = lazy(loader);
  return (
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  );
};

/**
 * Warm every page module so the next room is ready behind the doorframe
 * (route transitions reveal the new page through the door). Failures are
 * ignored here: a real navigation retries and shows the route error screen.
 */
export function prefetchRoutes() {
  Object.values(PAGES).forEach((load) => load().catch(() => {}));
}

/** basename follows Vite base, so the site also works under a sub-path (docs/DEPLOY.md). */
export const router = createBrowserRouter(
  [
    {
      element: <RootLayout />,
      errorElement: <RouteError />,
      children: [
        { path: '/', element: page(PAGES.home) },
        { path: '/create', element: page(PAGES.create) },
      { path: '/projects', element: page(PAGES.projects) },
        { path: '/studio/new', element: page(PAGES.newProject) },
        { path: '/studio/:projectId', element: page(PAGES.editor) },
        { path: '/collections', element: page(PAGES.collections) },
        { path: '/collections/:collectionId', element: page(PAGES.collection) },
        { path: '*', element: page(PAGES.notFound) },
      ],
    },
  ],
  { basename: import.meta.env.BASE_URL.replace(/\/$/, '') || '/' },
);
