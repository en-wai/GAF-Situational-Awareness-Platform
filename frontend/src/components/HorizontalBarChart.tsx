export interface BarDatum {
  label: string;
  value: number;
  color: string;
}

// A small, fixed-category bar chart (status/priority breakdowns) — deliberately
// hand-built rather than a charting library, since these are simple count-by-
// category bars with a fixed, known set of categories (no zoom/pan/scales needed).
export function HorizontalBarChart({ title, data }: { title: string; data: BarDatum[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-5 py-4">
      <h3 className="text-sm font-medium text-slate-300">{title}</h3>
      <div className="mt-4 space-y-3">
        {data.map((d) => {
          const pct = Math.round((d.value / max) * 100);
          return (
            <div key={d.label} className="flex items-center gap-3" title={`${d.label}: ${d.value}`}>
              <span className="w-28 shrink-0 truncate text-sm text-slate-400">{d.label}</span>
              <div className="h-3 flex-1 rounded-sm bg-slate-800">
                <div
                  className="h-3 rounded-r-[4px] transition-[width]"
                  style={{ width: `${pct}%`, backgroundColor: d.color }}
                />
              </div>
              <span className="w-6 shrink-0 text-right text-sm tabular-nums text-slate-300">
                {d.value}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
