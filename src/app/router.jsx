import { lazy, Suspense } from 'react';
import { createBrowserRouter } from 'react-router-dom';
import RootLayout from './RootLayout.jsx';
import RouteError from './RouteError.jsx';

const page = (loader) => {
  const Page = lazy(loader);
  return (
    <Suspense fallback={null}>
      <Page />
    </Suspense>
  );
};

/** Routes (docs/ARCHITECTURE.md §13). Each page module default-exports its page. */
export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    errorElement: <RouteError />,
    children: [
      { path: '/', element: page(() => import('@/features/projects/HomePage.jsx')) },
      { path: '/projects', element: page(() => import('@/features/projects/ProjectsPage.jsx')) },
      { path: '/studio/new', element: page(() => import('@/features/editor/NewProjectRoute.jsx')) },
      { path: '/studio/:projectId', element: page(() => import('@/features/editor/EditorPage.jsx')) },
      { path: '/collections', element: page(() => import('@/features/collections/CollectionsPage.jsx')) },
      { path: '/collections/:collectionId', element: page(() => import('@/features/collections/CollectionPage.jsx')) },
      { path: '*', element: page(() => import('@/features/projects/NotFoundPage.jsx')) },
    ],
  },
]);
