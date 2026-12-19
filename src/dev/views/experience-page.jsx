import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AppProviders } from '@/app/providers.jsx';
import ExperiencePage from '@/features/experience/ExperiencePage.jsx';

/*
 * Lab: the visitor flow on its own, in a MemoryRouter.
 *   /lab.html?view=experience-page                      the slideshow
 *   &at=%2F%3Fstep%3Dframes%26print%3Darchive-04        start at /?step=frames&print=archive-04
 *   &theme=dark                                          dark theme
 * Any link that leaves "/" lands on a probe that prints where it went.
 */
const params = new URLSearchParams(window.location.search);
const START = params.get('at') ?? '/';

function Arrived() {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <main className="grid min-h-dvh place-content-center gap-4 bg-app p-10 text-ink">
      <p className="type-eyebrow text-ink-subtle">Navigated to</p>
      <output data-arrived="" className="type-serif text-heading text-headline">
        {location.pathname}
        {location.search}
      </output>
      <button type="button" onClick={() => navigate(-1)} className="text-body text-primary-text underline">
        Back
      </button>
    </main>
  );
}

export default function ExperiencePageView() {
  return (
    <AppProviders theme={params.get('theme') === 'dark' ? 'dark' : 'light'}>
      <MemoryRouter initialEntries={[START]}>
        <Routes>
          <Route path="/" element={<ExperiencePage />} />
          <Route path="*" element={<Arrived />} />
        </Routes>
      </MemoryRouter>
    </AppProviders>
  );
}
