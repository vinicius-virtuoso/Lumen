import { formatNumber } from "@/lib/format";
import type { Widget } from "@/lib/types";

/** The chart's numbers as a table for screen readers; the drawing itself is a picture. */
export function DataTable({ title, data }: Pick<Widget, "title" | "data">) {
  return (
    <table aria-label={title} className="sr-only">
      <tbody>
        {data.map((point) => (
          <tr key={point.label}>
            <td>{point.label}</td>
            <td>{formatNumber(point.value)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
