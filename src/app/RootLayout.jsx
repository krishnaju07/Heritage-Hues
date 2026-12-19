import { useEffect } from 'react';
import { RoomTransition } from './transitions/RoomTransition.jsx';
import { WelcomeDoor } from './transitions/WelcomeDoor.jsx';

const PREFETCH_DELAY_MS = 1200;

/**
 * Root of every route: pages move room to room through the doorframe, and the
 * first visit of a session is welcomed by the opening door. Once the first
 * page has settled, the other pages are fetched in the background.
 */
export default function RootLayout() {
  useEffect(() => {
    let idleId;
    const timer = window.setTimeout(() => {
      const run = () => import('./router.jsx').then(({ prefetchRoutes }) => prefetchRoutes());
      idleId = 'requestIdleCallback' in window ? window.requestIdleCallback(run, { timeout: 3000 }) : window.setTimeout(run, 0);
    }, PREFETCH_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      if (idleId && 'cancelIdleCallback' in window) window.cancelIdleCallback(idleId);
    };
  }, []);

  return (
    <>
      <RoomTransition />
      <WelcomeDoor />
    </>
  );
}
