import type { ActivityItem } from "../api/dashboard";
import { describeActivity } from "../lib/describeActivity";
import { formatRelativeTime } from "../lib/formatRelativeTime";

export function ActivityFeed({ items }: { items: ActivityItem[] }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/60 px-5 py-4">
      <h3 className="text-sm font-medium text-slate-300">Recent activity</h3>
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">Nothing yet.</p>
      ) : (
        <ul className="mt-3 divide-y divide-slate-800">
          {items.map((item) => (
            <li key={item.id} className="flex items-center justify-between gap-4 py-2.5">
              <span className="text-sm text-slate-300">{describeActivity(item)}</span>
              <span className="shrink-0 text-xs text-slate-500">
                {formatRelativeTime(item.created_at)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
