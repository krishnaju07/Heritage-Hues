import { RouterProvider } from 'react-router-dom';
import { AppProviders } from './providers.jsx';
import { router } from './router.jsx';

/** Root: app-wide providers (theme, tooltips, toasts, confirm) around the router. */
export function App() {
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
