const COLORS = ['app', 'surface', 'raised', 'sunken', 'workspace', 'ink', 'ink-muted', 'ink-subtle', 'line', 'line-strong', 'primary', 'primary-text', 'accent', 'accent-text', 'success', 'warning', 'danger'];

/** Token sheet: colour roles and type scale in the current theme. */
export default function TokensView() {
  return (
    <main className="min-h-dvh bg-app p-10 text-ink">
      <p className="type-eyebrow text-accent-text">Design tokens</p>
      <h1 className="type-serif text-display">
        Where <em>Ajrakh</em> meets Kalamkari
      </h1>
      <div className="mt-10 grid grid-cols-4 gap-4">
        {COLORS.map((name) => (
          <div key={name} className="rounded-md border border-line bg-surface p-3">
            <div className="h-12 rounded-sm border border-line" style={{ background: `var(--color-${name})` }} />
            <p className="mt-2 text-label text-ink-muted">{name}</p>
          </div>
        ))}
      </div>
      <div className="mt-10 grid gap-3">
        <p className="type-serif text-title">Title — The Print Archive</p>
        <p className="text-heading font-medium">Heading — Border designer</p>
        <p className="text-lede text-ink-muted">Lede — Two storied craft traditions converge in a study of colour, line and movement.</p>
        <p className="text-body">Body — Hand-block printed Ajrakh silk · Tailored cotton-linen</p>
        <p className="type-eyebrow text-ink-subtle">Eyebrow — Spring / Summer</p>
      </div>
    </main>
  );
}
