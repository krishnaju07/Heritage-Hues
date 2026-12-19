import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter/wght.css';
import '@fontsource-variable/playfair-display/wght.css';
import '@fontsource-variable/playfair-display/wght-italic.css';
import '../styles/index.css';

/*
 * Dev-only component lab: /lab.html?view=<name> renders src/dev/views/<name>.jsx.
 * Add &theme=dark for the dark studio theme. Not part of the production build.
 */
const views = import.meta.glob('./views/*.jsx');
const params = new URLSearchParams(window.location.search);
const viewName = params.get('view');
document.documentElement.dataset.theme = params.get('theme') === 'dark' ? 'dark' : 'light';

const nameOf = (path) => path.replace('./views/', '').replace('.jsx', '');

function Index() {
  return (
    <main className="p-10">
      <h1 className="type-serif text-title">Lab</h1>
      <ul className="mt-6 grid gap-2">
        {Object.keys(views).map((path) => (
          <li key={path}>
            <a className="text-primary-text underline" href={`?view=${nameOf(path)}`}>
              {nameOf(path)}
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}

function Lab() {
  const loader = views[`./views/${viewName}.jsx`];
  if (!loader) return <Index />;
  const View = lazy(loader);
  return (
    <Suspense fallback={<p className="p-10 type-eyebrow">Loading view…</p>}>
      <View />
    </Suspense>
  );
}

// HMR can re-run this module: reuse the root instead of creating a second one.
const container = document.getElementById('root');
container.__labRoot ??= createRoot(container);
container.__labRoot.render(
  <StrictMode>
    <Lab />
  </StrictMode>,
);
