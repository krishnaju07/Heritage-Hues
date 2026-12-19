import { NavLink } from 'react-router-dom';
import { clsx as cn } from 'clsx';
import { SITE_NAV } from './siteNav.js';

/**
 * Primary navigation links. `layout="bar"` for the desktop header (gold underline on the
 * current page), `layout="stack"` for the mobile menu (large serif rows).
 *
 * @param {{ layout?: 'bar'|'stack', onNavigate?: () => void }} props
 */
export function SiteNavLinks({ layout = 'bar', onNavigate }) {
  const bar = layout === 'bar';
  return (
    <ul className={cn(bar ? 'flex items-center gap-1' : 'grid')}>
      {SITE_NAV.map((item) => (
        <li key={item.to}>
          <NavLink
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              cn(
                'group relative flex items-center rounded-sm transition-colors duration-150 ease-out-quint',
                bar
                  ? 'h-9 px-3 text-body font-medium pointer-coarse:h-11'
                  : 'type-serif h-14 border-b border-line text-heading',
                isActive ? 'text-ink' : 'text-ink-muted hover:text-ink',
              )
            }
          >
            {({ isActive }) => (
              <>
                {item.label}
                {bar ? (
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute inset-x-3 bottom-1 h-px origin-left bg-accent transition-transform duration-200 ease-out-quint',
                      isActive ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100',
                    )}
                  />
                ) : isActive ? (
                  <span aria-hidden="true" className="ml-auto size-1.5 rounded-full bg-accent" />
                ) : null}
              </>
            )}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}
