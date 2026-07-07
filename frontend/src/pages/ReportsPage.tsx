import { useEffect, useState } from "react";
import {
  fetchHotspots,
  fetchPatrolSummary,
  fetchSitrep,
  fetchWeeklySummary,
  type HotspotReport,
  type PatrolSummaryReport,
  type SitrepReport,
  type WeeklySummaryReport,
} from "../api/reports";
import { AppHeader } from "../components/AppHeader";
import { Badge } from "../components/Badge";
import { HorizontalBarChart, type BarDatum } from "../components/HorizontalBarChart";
import { INCIDENT_STATUS_COLORS, PATROL_STATUS_COLORS, PRIORITY_COLORS } from "../lib/colors";

// Incident *type* (9 values) is a magnitude comparison ("which types are
// most common"), not an identity distinction — a single sequential hue,
// not 9 categorical colors past the token ceiling. Same blue as the
// dashboard's sequential slot (Lesson 10).
const SEQUENTIAL_HUE = "#3987e5";

type ReportTab = "sitrep" | "weekly" | "patrols" | "hotspots";

const TABS: { id: ReportTab; label: string }[] = [
  { id: "sitrep", label: "SITREP" },
  { id: "weekly", label: "Weekly summary" },
  { id: "patrols", label: "Patrol summary" },
  { id: "hotspots", label: "Hotspots" },
];

const dateInputClass =
  "rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200";
const cardClass = "rounded-xl border border-slate-800 bg-slate-900/60 p-6";

function sortedEntries(record: Record<string, number>): [string, number][] {
  return Object.entries(record).sort((a, b) => b[1] - a[1]);
}

function toBars(record: Record<string, number>, colorFor: (key: string) => string): BarDatum[] {
  return sortedEntries(record).map(([key, value]) => ({
    label: key.replaceAll("_", " "),
    value,
    color: colorFor(key),
  }));
}

function SitrepView() {
  const [date, setDate] = useState("");
  const [report, setReport] = useState<SitrepReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load(d?: string) {
    fetchSitrep(d || undefined)
      .then((r) => {
        setReport(r);
        setDate(r.report_date);
      })
      .catch(() => setError("Could not load the SITREP."));
  }

  useEffect(() => load(), []);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <label className="text-sm text-slate-400">Date</label>
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          className={dateInputClass}
        />
        <button
          onClick={() => load(date)}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
        >
          Refresh
        </button>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}

      {report && (
        <>
          <div className={cardClass}>
            <h3 className="text-sm font-medium text-slate-300">
              New incidents — {report.report_date}
            </h3>
            {report.new_incidents.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No incidents reported on this date.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-800">
                {report.new_incidents.map((i) => (
                  <li key={i.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                    <div>
                      <span className="text-emerald-400">{i.incident_code}</span>{" "}
                      <span className="text-slate-200">{i.title}</span>
                      <span className="ml-2 text-slate-500">{i.region_name}</span>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Badge label={i.priority} color={PRIORITY_COLORS[i.priority]} />
                      <Badge label={i.status} color={INCIDENT_STATUS_COLORS[i.status]} />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className={cardClass}>
            <h3 className="text-sm font-medium text-slate-300">Active patrols</h3>
            {report.active_patrols.length === 0 ? (
              <p className="mt-3 text-sm text-slate-500">No patrols are currently active.</p>
            ) : (
              <ul className="mt-3 divide-y divide-slate-800">
                {report.active_patrols.map((p) => (
                  <li key={p.id} className="py-2.5 text-sm">
                    <span className="text-emerald-400">{p.patrol_code}</span>{" "}
                    <span className="text-slate-200">{p.objective}</span>
                    <span className="ml-2 text-slate-500">
                      {p.team_unit} · {p.region_name}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function DateRangeControls({
  startDate,
  endDate,
  setStartDate,
  setEndDate,
  onRefresh,
}: {
  startDate: string;
  endDate: string;
  setStartDate: (v: string) => void;
  setEndDate: (v: string) => void;
  onRefresh: () => void;
}) {
  return (
    <div className="flex items-center gap-3">
      <label className="text-sm text-slate-400">From</label>
      <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={dateInputClass} />
      <label className="text-sm text-slate-400">To</label>
      <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={dateInputClass} />
      <button onClick={onRefresh} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800">
        Refresh
      </button>
    </div>
  );
}

function WeeklySummaryView() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [report, setReport] = useState<WeeklySummaryReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load(s?: string, e?: string) {
    fetchWeeklySummary(s || undefined, e || undefined)
      .then((r) => {
        setReport(r);
        setStartDate(r.period_start);
        setEndDate(r.period_end);
      })
      .catch(() => setError("Could not load the weekly summary."));
  }

  useEffect(() => load(), []);

  return (
    <div className="space-y-6">
      <DateRangeControls
        startDate={startDate}
        endDate={endDate}
        setStartDate={setStartDate}
        setEndDate={setEndDate}
        onRefresh={() => load(startDate, endDate)}
      />

      {error && <p className="text-sm text-red-400">{error}</p>}

      {report && (
        <>
          <div className="grid grid-cols-2 gap-4">
            <div className={cardClass}>
              <p className="text-sm text-slate-400">Incidents ({report.period_start} to {report.period_end})</p>
              <p className="mt-1 text-3xl font-semibold text-slate-100">{report.incidents_total}</p>
            </div>
            <div className={cardClass}>
              <p className="text-sm text-slate-400">Patrols ({report.period_start} to {report.period_end})</p>
              <p className="mt-1 text-3xl font-semibold text-slate-100">{report.patrols_total}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <HorizontalBarChart title="Incidents by type" data={toBars(report.incidents_by_type, () => SEQUENTIAL_HUE)} />
            <HorizontalBarChart title="Incidents by priority" data={toBars(report.incidents_by_priority, (k) => PRIORITY_COLORS[k])} />
            <HorizontalBarChart title="Incidents by status" data={toBars(report.incidents_by_status, (k) => INCIDENT_STATUS_COLORS[k])} />
            <HorizontalBarChart title="Patrols by status" data={toBars(report.patrols_by_status, (k) => PATROL_STATUS_COLORS[k])} />
          </div>
        </>
      )}
    </div>
  );
}

function PatrolSummaryView() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [report, setReport] = useState<PatrolSummaryReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load(s?: string, e?: string) {
    fetchPatrolSummary(s || undefined, e || undefined)
      .then((r) => {
        setReport(r);
        setStartDate(r.period_start);
        setEndDate(r.period_end);
      })
      .catch(() => setError("Could not load the patrol summary."));
  }

  useEffect(() => load(), []);

  return (
    <div className="space-y-6">
      <DateRangeControls
        startDate={startDate}
        endDate={endDate}
        setStartDate={setStartDate}
        setEndDate={setEndDate}
        onRefresh={() => load(startDate, endDate)}
      />

      {error && <p className="text-sm text-red-400">{error}</p>}

      {report && (
        <div className={cardClass}>
          <h3 className="text-sm font-medium text-slate-300">
            {report.total} patrol{report.total === 1 ? "" : "s"} — {report.period_start} to {report.period_end}
          </h3>
          {report.patrols.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">No patrols in this period.</p>
          ) : (
            <ul className="mt-3 space-y-4">
              {report.patrols.map((p) => (
                <li key={p.id} className="border-b border-slate-800 pb-4 last:border-0 last:pb-0">
                  <div className="flex items-center justify-between gap-4">
                    <div className="text-sm">
                      <span className="text-emerald-400">{p.patrol_code}</span>{" "}
                      <span className="text-slate-200">{p.objective}</span>
                    </div>
                    <Badge label={p.status} color={PATROL_STATUS_COLORS[p.status]} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {p.patrol_type} · {p.team_unit} · {p.region_name} ·{" "}
                    {new Date(p.start_time).toLocaleDateString()}
                  </p>
                  {p.report_summary && <p className="mt-2 text-sm text-slate-300">{p.report_summary}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

function HotspotsView() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [report, setReport] = useState<HotspotReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  function load(s?: string, e?: string) {
    fetchHotspots(s || undefined, e || undefined)
      .then((r) => {
        setReport(r);
        setStartDate(r.period_start);
        setEndDate(r.period_end);
      })
      .catch(() => setError("Could not load hotspots."));
  }

  useEffect(() => load(), []);

  const bars: BarDatum[] =
    report?.hotspots.map((h) => ({ label: h.region_name, value: h.incident_count, color: SEQUENTIAL_HUE })) ?? [];

  return (
    <div className="space-y-6">
      <DateRangeControls
        startDate={startDate}
        endDate={endDate}
        setStartDate={setStartDate}
        setEndDate={setEndDate}
        onRefresh={() => load(startDate, endDate)}
      />

      {error && <p className="text-sm text-red-400">{error}</p>}

      {report && (
        <>
          <HorizontalBarChart title={`Incidents by region — ${report.period_start} to ${report.period_end}`} data={bars} />

          <div className={cardClass}>
            <h3 className="text-sm font-medium text-slate-300">Priority breakdown by region</h3>
            <ul className="mt-3 divide-y divide-slate-800">
              {report.hotspots.map((h) => (
                <li key={h.region_id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                  <span className="text-slate-200">{h.region_name}</span>
                  <div className="flex gap-2">
                    {Object.entries(h.by_priority).map(([priority, count]) => (
                      <Badge key={priority} label={`${priority}: ${count}`} color={PRIORITY_COLORS[priority]} />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

export function ReportsPage() {
  const [tab, setTab] = useState<ReportTab>("sitrep");

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <AppHeader />

      <main className="mx-auto max-w-4xl px-6 py-8">
        <h2 className="mb-6 text-lg font-semibold">Reports</h2>

        <div className="mb-6 flex gap-1 border-b border-slate-800">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-3 py-2 text-sm ${
                tab === t.id
                  ? "border-b-2 border-emerald-500 text-slate-100"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "sitrep" && <SitrepView />}
        {tab === "weekly" && <WeeklySummaryView />}
        {tab === "patrols" && <PatrolSummaryView />}
        {tab === "hotspots" && <HotspotsView />}
      </main>
    </div>
  );
}
