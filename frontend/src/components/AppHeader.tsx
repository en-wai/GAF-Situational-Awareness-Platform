import { NavLink } from "react-router-dom";
import { useAuth } from "../auth/AuthContext";

const NAV_LINK_CLASS = ({ isActive }: { isActive: boolean }) =>
  `rounded-lg px-3 py-1.5 text-sm ${
    isActive ? "bg-slate-800 text-slate-100" : "text-slate-400 hover:text-slate-200"
  }`;

export function AppHeader() {
  const { user, logout } = useAuth();

  return (
    <header className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
      <div className="flex items-center gap-6">
        <div>
          <h1 className="text-base font-semibold text-slate-100">GAF Operational Awareness Platform</h1>
          <p className="text-xs text-slate-500">Demo — simulated data only</p>
        </div>
        <nav className="flex items-center gap-1">
          <NavLink to="/" end className={NAV_LINK_CLASS}>
            Dashboard
          </NavLink>
          <NavLink to="/map" className={NAV_LINK_CLASS}>
            Map
          </NavLink>
          <NavLink to="/incidents" className={NAV_LINK_CLASS}>
            Incidents
          </NavLink>
          <NavLink to="/patrols" className={NAV_LINK_CLASS}>
            Patrols
          </NavLink>
          <NavLink to="/reports" className={NAV_LINK_CLASS}>
            Reports
          </NavLink>
          <NavLink to="/ai-drafting" className={NAV_LINK_CLASS}>
            AI Drafting
          </NavLink>
        </nav>
      </div>
      <div className="flex items-center gap-4">
        <span className="text-sm text-slate-400">
          {user?.full_name} · {user?.role}
        </span>
        <button
          onClick={logout}
          className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800"
        >
          Log out
        </button>
      </div>
    </header>
  );
}
