import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

/** "Collections › <name>" trail at the top of a collection page. */
export function CollectionBreadcrumb({ name }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-1.5 text-label text-ink-subtle">
        <li>
          <Link to="/collections" className="rounded-xs hover:text-ink">
            Collections
          </Link>
        </li>
        <li aria-hidden="true">
          <ChevronRight size={14} strokeWidth={1.5} />
        </li>
        <li aria-current="page" className="truncate text-ink-muted">
          {name}
        </li>
      </ol>
    </nav>
  );
}
