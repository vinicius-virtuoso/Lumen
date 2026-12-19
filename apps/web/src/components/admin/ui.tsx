/** Small layout pieces shared by the admin screens: solid panels, never glass. */

export function PageHeader({ title, description }: { title: string; description?: string }) {
  return (
    <header className="mb-8">
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
    </header>
  );
}

const slug = (text: string) => `panel-${text.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

export function Panel({ title, children, className = "" }: { title: string; children: React.ReactNode; className?: string }) {
  const id = slug(title);
  return (
    <section aria-labelledby={id} className={`rounded-2xl border border-border bg-surface p-6 ${className}`}>
      <h2 id={id} className="mb-4 text-base font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}

export const tableClass = "w-full text-left text-sm";
export const thClass = "border-b border-border px-3 py-2 text-xs font-medium uppercase tracking-wide text-muted";
export const tdClass = "border-b border-border/60 px-3 py-3 align-middle";
export const labelClass = "mb-2 block text-sm font-medium";
export const mutedClass = "text-sm text-muted";
export const pillClass = "inline-block rounded-full border px-2 py-0.5 text-xs";
