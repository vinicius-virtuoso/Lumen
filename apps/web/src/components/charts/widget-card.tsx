import { formatNumber } from "@/lib/format";
import type { Widget } from "@/lib/types";
import { BarChart } from "./bar-chart";
import { LineChart } from "./line-chart";

/** One solid card per widget: cards and charts are never glass. */
export function WidgetCard({ widget }: { widget: Widget }) {
  const wide = widget.kind === "line";

  return (
    <section aria-labelledby={`w-${widget.title}`} className={`rounded-2xl border border-border bg-surface p-6 ${wide ? "lg:col-span-2" : ""}`}>
      <h2 id={`w-${widget.title}`} className="mb-4 text-sm font-medium text-muted">
        {widget.title}
      </h2>
      {widget.kind === "kpi" && <p className="text-4xl font-semibold tracking-tight tabular-nums">{formatNumber(widget.data[0]?.value ?? 0)}</p>}
      {widget.kind === "line" && <LineChart title={widget.title} data={widget.data} />}
      {widget.kind === "bar" && <BarChart title={widget.title} data={widget.data} />}
    </section>
  );
}
