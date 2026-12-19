import { GarmentPreview } from '@/components/preview';
import { GARMENTS } from '@/assets/garments';
import { clsx as cn } from 'clsx';

/**
 * Garment picker as a native radio group (arrow keys move between garments), each option a
 * flat preview tile.
 *
 * @param {{ name: string, value: string, onChange: (garmentId: string) => void }} props
 */
export function GarmentChoice({ name, value, onChange }) {
  return (
    <fieldset>
      <legend className="type-eyebrow text-ink-subtle">Garment</legend>
      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
        {GARMENTS.map((garment) => {
          const checked = garment.id === value;
          return (
            <label
              key={garment.id}
              className={cn(
                'group relative grid cursor-pointer gap-1.5 rounded-md border bg-surface p-1.5 transition-[border-color,box-shadow] duration-150',
                'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
                checked
                  ? 'border-primary ring-1 ring-primary'
                  : 'border-line hover:border-line-strong',
              )}
            >
              <input
                type="radio"
                name={name}
                value={garment.id}
                checked={checked}
                onChange={() => onChange(garment.id)}
                className="sr-only"
              />
              <span className="block overflow-hidden rounded-sm bg-app">
                <GarmentPreview
                  garmentId={garment.id}
                  alt=""
                  className="aspect-square w-full p-2"
                />
              </span>
              <span className="px-1 pb-1">
                <span className="type-serif block text-body">{garment.name}</span>
                <span className="block text-micro text-ink-subtle">{garment.category}</span>
              </span>
              {checked ? (
                <span
                  aria-hidden="true"
                  className="absolute right-2 top-2 size-2.5 rotate-45 bg-accent"
                />
              ) : null}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
