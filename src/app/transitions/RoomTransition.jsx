import { useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType, useOutlet } from 'react-router-dom';
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'framer-motion';
import { doorwayAt, doorwayClip, framePath, initialDoorway } from './doorway.js';

const DURATION = 0.72;
const EASE = [0.65, 0, 0.35, 1];
const FADE_DURATION = 0.15;

/** Route key: query-only and hash changes stay in the same room. */
const roomOf = (location) => location.pathname;

/**
 * The doorframe walk is reserved for the moment someone chooses to create (client, 14:13:
 * "too much door animation, keep it only when someone says create"). Every other page
 * change switches instantly.
 */
const CREATE_ROOM = '/create';
const walksThroughDoor = (from, to) => to === CREATE_ROOM && from !== CREATE_ROOM;

/**
 * Renders the current route. When someone goes to /create it walks from the
 * previous room into the next one through a doorframe (docs/DESIGN_SYSTEM.md);
 * all other navigations, and replace navigations, switch instantly.
 * The leaving page keeps its component instance (same key), so it is not
 * remounted and runs no effects again while it fades behind the frame.
 */
export function RoomTransition() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const outlet = useOutlet();
  const reducedMotion = useReducedMotion();
  const room = roomOf(location);

  const committed = useRef({ room, outlet, scrollY: 0 });
  const [trackedRoom, setTrackedRoom] = useState(room);
  const [leaving, setLeaving] = useState(null);

  // Derived state: detect the room change in the same render that shows it.
  if (trackedRoom !== room) {
    setTrackedRoom(room);
    const previous = committed.current;
    if (navigationType !== 'REPLACE' && walksThroughDoor(previous.room, room)) {
      setLeaving({ room: previous.room, element: previous.outlet, scrollY: previous.scrollY, to: room });
    } else {
      setLeaving(null);
    }
  }

  useLayoutEffect(() => {
    committed.current = { ...committed.current, room, outlet };
  });

  useLayoutEffect(() => {
    const remember = () => {
      committed.current.scrollY = window.scrollY;
    };
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, []);

  const pages = leaving
    ? [
        { key: leaving.room, element: leaving.element, role: 'leaving', scrollY: leaving.scrollY },
        { key: room, element: outlet, role: 'entering' },
      ]
    : [{ key: room, element: outlet, role: 'current' }];

  return (
    <>
      {pages.map((page) => (
        <RoomPage key={page.key} role={page.role} scrollY={page.scrollY}>
          {page.element}
        </RoomPage>
      ))}
      {leaving && (
        <Doorway
          key={leaving.to}
          reducedMotion={reducedMotion}
          onDone={() => setLeaving((current) => (current?.to === leaving.to ? null : current))}
        />
      )}
    </>
  );
}

/**
 * One page slot. Its DOM structure never changes between roles, so a page moves
 * from "current" to "leaving" without being remounted.
 */
function RoomPage({ role, scrollY = 0, children }) {
  const isLeaving = role === 'leaving';
  const isEntering = role === 'entering';
  return (
    <div
      data-room={role}
      aria-hidden={isLeaving || undefined}
      inert={isLeaving || undefined}
      className={
        isLeaving
          ? 'pointer-events-none fixed inset-0 z-0 overflow-hidden'
          : isEntering
            ? 'fixed inset-0 z-[2] overflow-hidden bg-app'
            : 'relative'
      }
    >
      <div style={isLeaving ? { transform: `translateY(${-scrollY}px)` } : undefined}>{children}</div>
    </div>
  );
}

/**
 * The doorframe overlay. Drives the entering page's clip-path and the frame
 * path from one progress value; reduced motion becomes a short crossfade.
 */
function Doorway({ reducedMotion, onDone }) {
  const progress = useMotionValue(0);
  const [viewport] = useState(() => ({ vw: window.innerWidth, vh: window.innerHeight }));
  const [start] = useState(() => initialDoorway(viewport.vw, viewport.vh));
  const rect = useTransform(progress, (p) => doorwayAt(p, start, viewport.vw, viewport.vh));
  const clipPath = useTransform(rect, (r) => doorwayClip(r, viewport.vw, viewport.vh));
  const path = useTransform(rect, (r) => framePath(r));
  const veil = useTransform(progress, [0, 0.15, 1], [0, 0.55, 0.2]);
  const fade = useTransform(progress, [0, 1], [0, 1]);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    const entering = document.querySelector('[data-room="entering"]');
    const unsubscribe = reducedMotion
      ? fade.on('change', (value) => {
          if (entering) entering.style.opacity = String(value);
        })
      : clipPath.on('change', (value) => {
          if (entering) entering.style.clipPath = value;
        });
    if (entering) {
      if (reducedMotion) entering.style.opacity = '0';
      else entering.style.clipPath = clipPath.get();
    }
    const controls = animate(progress, 1, {
      duration: reducedMotion ? FADE_DURATION : DURATION,
      ease: reducedMotion ? 'linear' : EASE,
      onComplete: () => {
        if (entering) {
          entering.style.clipPath = '';
          entering.style.opacity = '';
        }
        onDone();
      },
    });
    return () => {
      controls.stop();
      unsubscribe();
    };
    // Runs once per doorway: the key changes for every navigation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (reducedMotion) return null;
  return (
    <>
      {/* The veil dims the room being left (below the entering page, above the leaving one). */}
      <motion.div aria-hidden className="pointer-events-none fixed inset-0 z-[1] bg-app" style={{ opacity: veil }} />
      <svg
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[3] h-full w-full"
        viewBox={`0 0 ${viewport.vw} ${viewport.vh}`}
        preserveAspectRatio="none"
      >
        <motion.path d={path} className="fill-brand-frame" />
      </svg>
    </>
  );
}
