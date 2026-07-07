import { useEffect, useState } from "react";
import { fetchSitrep, type SitrepReport } from "../api/reports";
import { AppHeader } from "../components/AppHeader";
import { draftSitrepNarrative } from "../lib/draftSitrep";

export function AiDraftingPage() {
  const [date, setDate] = useState("");
  const [report, setReport] = useState<SitrepReport | null>(null);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function load(d?: string) {
    fetchSitrep(d || undefined)
      .then((r) => {
        setReport(r);
        setDate(r.report_date);
        setDraft(draftSitrepNarrative(r));
      })
      .catch(() => setError("Could not load data to draft from."));
  }

  useEffect(() => load(), []);

  async function handleCopy() {
    await navigator.clipboard.writeText(draft);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <AppHeader />

      <main className="mx-auto max-w-3xl px-6 py-8">
        <h2 className="text-lg font-semibold">AI Drafting (placeholder)</h2>
        <p className="mt-1 text-sm text-slate-500">
          This draft is composed locally with deterministic, rule-based templates — no
          external AI/LLM service is called. It demonstrates where a real drafting
          assistant would plug in: structured data in, an editable narrative out.
        </p>

        <div className="mt-6 flex items-center gap-3">
          <label className="text-sm text-slate-400">SITREP date</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-slate-200"
          />
          <button
            onClick={() => load(date)}
            className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
          >
            Regenerate draft
          </button>
        </div>

        {error && <p className="mt-4 text-sm text-red-400">{error}</p>}

        {report && (
          <div className="mt-6 rounded-xl border border-slate-800 bg-slate-900/60 p-6">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-medium text-slate-300">
                Draft — editable before use
              </h3>
              <button
                onClick={handleCopy}
                className="rounded-lg border border-slate-700 px-3 py-1 text-xs text-slate-300 hover:bg-slate-800"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={16}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-sm text-slate-100 focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        )}
      </main>
    </div>
  );
}
