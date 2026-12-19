import { formatNumber } from "@/lib/format";
import type { Widget } from "@/lib/types";
import { DataTable } from "./data-table";

const W = 480;
const H = 200;
const PAD = { top: 28, right: 16, bottom: 28, left: 16 }; // room above for the last value's label

export function LineChart({ title, data }: Pick<Widget, "title" | "data">) {
  const values = data.map((point) => point.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => PAD.left + (data.length === 1 ? (W - PAD.left - PAD.right) / 2 : (i * (W - PAD.left - PAD.right)) / (data.length - 1));
  const y = (value: number) => PAD.top + (1 - (value - min) / span) * (H - PAD.top - PAD.bottom);
  const path = data.map((point, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(point.value).toFixed(1)}`).join(" ");
  const last = data.length - 1;

  return (
    <>
      <svg role="img" aria-label={title} viewBox={`0 0 ${W} ${H}`} className="h-auto w-full">
        <path d={`${path} L${x(last)},${H - PAD.bottom} L${x(0)},${H - PAD.bottom} Z`} fill="var(--amber)" opacity="0.12" />
        <path d={path} fill="none" stroke="var(--amber-soft)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((point, i) => (
          <circle key={point.label} cx={x(i)} cy={y(point.value)} r="3" fill="var(--amber-soft)" />
        ))}
        {data.map((point, i) => (
          <text key={point.label} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">
            {point.label}
          </text>
        ))}
        <text x={x(last)} y={y(data[last].value) - 10} textAnchor="end" fontSize="12" fontWeight="600" fill="var(--foreground)">
          {formatNumber(data[last].value)}
        </text>
      </svg>
      <DataTable title={title} data={data} />
    </>
  );
}
