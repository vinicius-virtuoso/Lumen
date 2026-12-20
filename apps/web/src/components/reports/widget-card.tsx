"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/motion/card";
import { chartLabels } from "@/lib/messages-pt";
import { formatNumber } from "@/lib/format";
import type { Widget } from "@/lib/types";
import { BarChart, BarChartLegend, BarChartPlot, BarChartTooltip } from "@/components/charts/bar-chart";
import { LineChart, LineChartPlot, LineChartTooltip } from "@/components/charts/line-chart";

/** One card per widget. Client component because the charts take formatter functions. */
export function WidgetCard({ widget, className }: { widget: Widget; className?: string }) {
  const categories = widget.data.map((point) => point.label);
  const series = [{ id: "value", name: widget.title, color: "var(--chart-1)", values: widget.data.map((point) => point.value) }];

  if (widget.kind === "kpi") {
    // Plain text on purpose: an animated ticker starts at zero, which reads as a real (wrong) value until it finishes.
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle as="h2" className="text-sm font-medium text-muted-foreground">
            {widget.title}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">{formatNumber(widget.data[0]?.value ?? 0)}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle as="h2">{widget.title}</CardTitle>
      </CardHeader>
      <CardContent>
        {widget.kind === "line" && (
          <LineChart series={series} categories={categories} variant="area" label={widget.title} formatValue={formatNumber} labels={chartLabels}>
            <LineChartPlot height={280} />
            <LineChartTooltip />
          </LineChart>
        )}
        {widget.kind === "bar" && (
          <BarChart series={series} categories={categories} orientation="horizontal" label={widget.title} formatValue={formatNumber} labels={chartLabels}>
            <BarChartPlot />
            <BarChartTooltip />
            <BarChartLegend />
          </BarChart>
        )}
      </CardContent>
    </Card>
  );
}
