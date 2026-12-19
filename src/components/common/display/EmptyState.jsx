import { cx } from '../internal/cx.js';
import { renderIcon } from '../internal/renderIcon.jsx';
import { AjrakhMark } from './AjrakhMark.jsx';

/**
 * Empty state: Ajrakh line medallion in Sandstone at 40 % (decorative), an optional icon,
 * a serif title, a short description and one helpful action.
 *
 * @param {object} props
 * @param {import('react').ElementType | import('react').ReactElement} [props.icon]
 * @param {import('react').ReactNode} props.title
 * @param {import('react').ReactNode} [props.description]
 * @param {import('react').ReactNode} [props.action]   usually one Button
 * @param {'sm' | 'md'} [props.size='md']              sm for panels, md for pages
 * @param {'h2' | 'h3' | 'h4' | 'p'} [props.titleAs='h3']
 */
export function EmptyState({ icon, title, description, action, size = 'md', titleAs: Title = 'h3', className }) {
  const small = size === 'sm';
  return (
    <div className={cx('flex flex-col items-center text-center', small ? 'px-4 py-6' : 'px-6 py-12', className)}>
      <div className={cx('relative flex items-center justify-center', small ? 'mb-3 size-16' : 'mb-5 size-24')}>
        <AjrakhMark className="absolute inset-0 size-full text-accent opacity-40" />
        {icon ? (
          <span className={cx('relative flex items-center justify-center rounded-full bg-surface text-accent-text shadow-hairline', small ? 'size-8' : 'size-10')}>
            {renderIcon(icon, { size: small ? 15 : 18 })}
          </span>
        ) : null}
      </div>
      <Title className={cx('type-serif text-headline', small ? 'text-lede' : 'text-heading')}>{title}</Title>
      {description ? <p className={cx('mt-2 max-w-sm text-ink-muted', small ? 'text-label' : 'text-body')}>{description}</p> : null}
      {action ? <div className={small ? 'mt-4' : 'mt-6'}>{action}</div> : null}
    </div>
  );
}
