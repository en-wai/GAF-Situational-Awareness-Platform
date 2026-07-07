import type { SitrepReport } from "../api/reports";

// A deliberately deterministic, rule-based text composer — NOT a call to any
// AI/LLM service. This is the placeholder the roadmap calls for: it shows
// the UX shape a real drafting assistant would fill (structured data in,
// a reviewable/editable narrative out) using plain template logic that runs
// entirely in the browser. Swapping this function's body for a real model
// call later would not require changing anything else on this page.
export function draftSitrepNarrative(report: SitrepReport): string {
  const lines: string[] = [];

  lines.push(`SITUATION REPORT — ${report.report_date}`);
  lines.push("");
  lines.push("1. INCIDENTS");

  if (report.new_incidents.length === 0) {
    lines.push("No new incidents were reported on this date.");
  } else {
    for (const i of report.new_incidents) {
      lines.push(
        `- ${i.incident_code}: A ${i.priority}-priority ${i.incident_type.replaceAll("_", " ")} incident was reported in ${i.region_name} (status: ${i.status.replaceAll("_", " ")}). ${i.title}.`,
      );
    }
    const priorityBreakdown = Object.entries(report.incidents_by_priority)
      .map(([priority, count]) => `${count} ${priority}`)
      .join(", ");
    lines.push("");
    lines.push(`In total, ${report.new_incidents.length} incident(s) were reported (${priorityBreakdown}).`);
  }

  lines.push("");
  lines.push("2. PATROLS");

  if (report.active_patrols.length === 0) {
    lines.push("No patrols are currently active.");
  } else {
    for (const p of report.active_patrols) {
      lines.push(`- ${p.patrol_code} (${p.team_unit}) is conducting: ${p.objective}, in ${p.region_name}.`);
    }
  }

  lines.push("");
  lines.push("3. ASSESSMENT");

  const critical = report.incidents_by_priority.critical ?? 0;
  const high = report.incidents_by_priority.high ?? 0;
  if (critical > 0) {
    lines.push(
      `Elevated threat level: ${critical} critical-priority incident(s) reported and require immediate attention.`,
    );
  } else if (high > 0) {
    lines.push(`Moderate threat level: ${high} high-priority incident(s) reported and under review.`);
  } else {
    lines.push("No significant escalation indicators for this period.");
  }

  return lines.join("\n");
}
