import type { ActivityItem } from "../api/dashboard";

const ACTION_VERBS: Record<string, string> = {
  LOGIN_SUCCESS: "logged in",
  CREATE_INCIDENT: "created incident",
  UPDATE_INCIDENT: "updated incident",
  DELETE_INCIDENT: "deleted incident",
  CREATE_PATROL: "created patrol",
  UPDATE_PATROL: "updated patrol",
  DELETE_PATROL: "deleted patrol",
  ADD_WAYPOINT: "added a waypoint to patrol",
  DELETE_WAYPOINT: "removed a waypoint from patrol",
  CREATE_FACILITY: "created facility",
  UPDATE_FACILITY: "updated facility",
  DELETE_FACILITY: "deleted facility",
};

export function describeActivity(item: ActivityItem): string {
  const who = item.username ?? "Someone";
  const verb = ACTION_VERBS[item.action] ?? item.action.toLowerCase().replaceAll("_", " ");
  const target = item.entity_id != null ? ` #${item.entity_id}` : "";
  return `${who} ${verb}${target}`;
}
