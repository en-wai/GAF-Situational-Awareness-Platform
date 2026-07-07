// Shared color assignments across the dashboard (Lesson 10) and map (Lesson 11)
// so the same category always reads as the same color everywhere in the app.
// Colors are the dataviz skill's validated dark-mode categorical slots (fixed
// order, never re-sorted by value), re-validated against this app's actual
// surface color (Tailwind slate-950, #020617) — see LEARNING_GUIDE.md Lesson 10.

export const INCIDENT_STATUS_ORDER: [string, string][] = [
  ["open", "#3987e5"],
  ["under_review", "#199e70"],
  ["closed", "#c98500"],
];

export const PATROL_STATUS_ORDER: [string, string][] = [
  ["planned", "#3987e5"],
  ["active", "#199e70"],
  ["completed", "#c98500"],
  ["cancelled", "#008300"],
];

// Priority is a 4-step severity ladder, a direct fit for the skill's reserved
// status palette (good/warning/serious/critical) rather than generic categorical
// hues.
export const PRIORITY_ORDER: [string, string][] = [
  ["low", "#0ca30c"],
  ["medium", "#fab219"],
  ["high", "#ec835a"],
  ["critical", "#d03b3b"],
];

export const INCIDENT_STATUS_COLORS = Object.fromEntries(INCIDENT_STATUS_ORDER);
export const PATROL_STATUS_COLORS = Object.fromEntries(PATROL_STATUS_ORDER);
export const PRIORITY_COLORS = Object.fromEntries(PRIORITY_ORDER);

// Facilities aren't a dashboard chart category, so they get their own fixed
// accent — the categorical palette's slot 5 (violet), distinct from every
// incident/patrol color above so the map layers never collide visually.
export const FACILITY_COLOR = "#9085e9";
