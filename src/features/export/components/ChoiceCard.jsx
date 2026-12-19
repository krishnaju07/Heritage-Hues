import { cn } from '@/utils';

/**
 * One option of a radio group, drawn as a selectable card. A native radio input carries
 * the semantics, so arrow keys move between cards and screen readers announce
 * "radio, 2 of 6, checked". Selected = burgundy ring with a gold corner tick (DESIGN_SYSTEM).
 * @param {object} props
 * @param {string} props.name               radio group name
 * @param {string} props.value
 * @param {boolean} props.checked
 * @param {(value: string) => void} props.onSelect
 * @param {boolean} [props.disabled]
 * @param {string} [props.labelledBy]       id of the name element, when the card also holds a description
 * @param {string} [props.describedBy]      id of a description/reason element
 * @param {string} [props.className]
 * @param {import('react').ReactNode} props.children
 */
export function ChoiceCard({ name, value, checked, onSelect, disabled = false, labelledBy, describedBy, className, children }) {
  return (
    <label
      className={cn(
        'group relative flex cursor-pointer rounded-md border border-line bg-surface text-left',
        'transition-[transform,box-shadow,border-color] duration-150 ease-out-quint',
        'hover:-translate-y-0.5 hover:border-line-strong hover:shadow-panel active:translate-y-0',
        'has-[:checked]:border-primary has-[:checked]:shadow-[0_0_0_1px_var(--color-primary)]',
        'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus',
        'has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-60 has-[:disabled]:hover:translate-y-0 has-[:disabled]:hover:shadow-none',
        'motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        className,
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        onChange={() => onSelect(value)}
        className="sr-only"
      />
      {children}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 size-3 rounded-tr-md bg-accent opacity-0 transition-opacity duration-150 [clip-path:polygon(0_0,100%_0,100%_100%)] group-has-[:checked]:opacity-100"
      />
    </label>
  );
}
