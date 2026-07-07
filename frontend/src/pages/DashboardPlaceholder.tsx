import { useAuth } from "../auth/AuthContext";

export function DashboardPlaceholder() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
        <div>
          <h1 className="text-base font-semibold">GAF Operational Awareness Platform</h1>
          <p className="text-xs text-slate-500">Demo — simulated data only</p>
        </div>
        <button
          onClick={logout}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800"
        >
          Log out
        </button>
      </header>

      <main className="mx-auto max-w-2xl px-6 py-16 text-center">
        <p className="text-sm text-emerald-400">Signed in successfully</p>
        <h2 className="mt-2 text-2xl font-semibold">Welcome, {user?.full_name}</h2>
        <p className="mt-1 text-slate-400">
          {user?.role} · {user?.unit}
        </p>
        <div className="mt-8 rounded-xl border border-slate-800 bg-slate-900/60 px-6 py-8 text-sm text-slate-400">
          The real dashboard (incident/patrol stats, activity feed, charts) arrives in Lesson 10.
          This placeholder just proves the login → protected page round trip works end to end.
        </div>
      </main>
    </div>
  );
}
