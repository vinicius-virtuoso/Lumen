"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/motion/card";
import { NumberTicker } from "@/components/motion/number-ticker";
import { chartLabels } from "@/lib/messages-pt";
import { formatNumber } from "@/lib/format";
import type { Widget } from "@/lib/types";
import { BarChart, BarChartLegend, BarChartPlot, BarChartTooltip } from "@/components/charts/bar-chart";
import { LineChart, LineChartPlot, LineChartTooltip } from "@/components/charts/line-chart";

/** One card per widget. Client component because the charts take formatter functions. */
export function WidgetCard({ widget }: { widget: Widget }) {
  const categories = widget.data.map((point) => point.label);
  const series = [{ id: "value", name: widget.title, color: "var(--chart-1)", values: widget.data.map((point) => point.value) }];

  return (
    <Card className={widget.kind === "line" ? "lg:col-span-2" : widget.kind === "bar" ? "lg:col-span-3" : undefined}>
      <CardHeader>
        <CardTitle as="h2">{widget.title}</CardTitle>
        {widget.kind === "kpi" && <CardDescription>Valor atual</CardDescription>}
      </CardHeader>
      <CardContent>
        {widget.kind === "kpi" && (
          <p className="text-3xl font-semibold tracking-tight tabular-nums">
            <NumberTicker value={widget.data[0]?.value ?? 0} locale="pt-BR" />
          </p>
        )}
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
