import { cn } from "@/lib/utils";

/** Layout pieces shared by the screens: one page rhythm (32px between blocks, 24px inside cards). */

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {description && <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions}
    </header>
  );
}

const slug = (text: string) => `panel-${text.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

export function Panel({
  title,
  description,
  children,
  className,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const id = slug(title);
  return (
    <section aria-labelledby={id} className={cn("rounded-2xl border border-border bg-card p-6 shadow-sm", className)}>
      <h2 id={id} className="text-base font-semibold tracking-tight">
        {title}
      </h2>
      {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}

export const tableClass = "w-full text-left text-sm";
export const thClass = "border-b border-border px-3 py-2.5 text-xs font-medium uppercase tracking-wide text-muted-foreground";
export const tdClass = "border-b border-border/60 px-3 py-3.5 align-middle";
export const mutedClass = "text-sm text-muted-foreground";
export const pillClass = "inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-medium";
