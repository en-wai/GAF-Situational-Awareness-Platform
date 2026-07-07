export function Badge({ label, color }: { label: string; color: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 px-2 py-0.5 text-xs text-slate-300">
      <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
      {label.replaceAll("_", " ")}
    </span>
  );
}
