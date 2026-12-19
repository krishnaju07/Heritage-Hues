/**
 * Body of an Export Studio tab: choices in a scrolling column on the left, the large
 * preview on the right, and the footer pinned below both. On phones the preview sits on
 * top at a fixed height and the choices scroll beneath it.
 * @param {{ aside: import('react').ReactNode, preview: import('react').ReactNode, footer: import('react').ReactNode, asideLabel: string }} props
 */
export function ExportLayout({ aside, preview, footer, asideLabel }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="flex h-[38dvh] shrink-0 md:order-2 md:h-auto md:min-w-0 md:flex-1">{preview}</div>
        <div
          role="group"
          aria-label={asideLabel}
          className="scrollbar-thin min-h-0 flex-1 overflow-y-auto border-line px-4 sm:px-6 md:order-1 md:w-[21.5rem] md:flex-none md:border-r lg:w-[24rem]"
        >
          {aside}
        </div>
      </div>
      {footer}
    </div>
  );
}
