/**
 * Content for assistive technology only (still focusable if it is a control).
 * @param {{ as?: import('react').ElementType, children?: import('react').ReactNode } & Record<string, unknown>} props
 */
export function VisuallyHidden({ as: Component = 'span', children, ...rest }) {
  return (
    <Component className="sr-only" {...rest}>
      {children}
    </Component>
  );
}
