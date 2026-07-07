// Mirrors the backend's WRITE_ROLES / admin-only split (see API_DOCS.md) so
// the UI can hide actions a user's role would just get a 403 for anyway —
// the actual enforcement still lives server-side; this is UX, not security.
const WRITE_ROLES = new Set(["admin", "army_hq", "brigade", "battalion"]);

export function canWrite(role: string | undefined): boolean {
  return !!role && WRITE_ROLES.has(role);
}

export function canDelete(role: string | undefined): boolean {
  return role === "admin";
}
