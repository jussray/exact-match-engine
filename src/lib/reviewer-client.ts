import type { ReconState } from "./recon/types";
export type ReviewerRole = "admin" | "reviewer";
export type ReviewerUser = { id: string; email: string };
export type ReviewerSession = { user: ReviewerUser; role: ReviewerRole };
export type Workspace = { state: ReconState; revision: number; updated_at: string | null };
export type Saved = { revision: number; updated_at: string };

export class ReviewerApiError extends Error {
  constructor(public readonly status: number, message: string) { super(message); }
}

async function read(path: string, init: RequestInit = {}): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(path, { ...init, credentials: "same-origin", cache: "no-store", redirect: "error", headers: { Accept: "application/json", ...init.headers } });
  } catch {
    throw new ReviewerApiError(0, "Reviewer service could not be reached.");
  }
  if (!response.ok) {
    const message = response.status === 409 ? "Workspace changed or access was revoked. Reload before editing again." :
      response.status === 401 || response.status === 403 ? "Reviewer authorization required." : "Reviewer service unavailable.";
    throw new ReviewerApiError(response.status, message);
  }
  if (!response.headers.get("content-type")?.toLowerCase().startsWith("application/json")) {
    throw new ReviewerApiError(502, "Reviewer service returned an unexpected response.");
  }
  try { return await response.json(); } catch { throw new ReviewerApiError(502, "Reviewer service returned invalid JSON."); }
}

const record = (x: unknown): x is Record<string, unknown> => Boolean(x && typeof x === "object" && !Array.isArray(x));
const validRevision = (n: unknown): n is number => typeof n === "number" && Number.isSafeInteger(n) && n >= 0;
const stateKeys = ["claims", "evidence", "receipts", "runs", "continuity", "cookies", "attacks", "rules"];
export function parseSession(x: unknown): ReviewerSession {
  if (!record(x) || !record(x.user) || typeof x.user.id !== "string" || !x.user.id ||
      typeof x.user.email !== "string" || !x.user.email || (x.role !== "admin" && x.role !== "reviewer"))
    throw new ReviewerApiError(502, "Invalid reviewer session.");
  return { user: { id: x.user.id, email: x.user.email }, role: x.role };
}
export function parseWorkspace(x: unknown): Workspace {
  if (!record(x) || !validRevision(x.revision) || !record(x.state) ||
      !stateKeys.every(k => Array.isArray((x.state as Record<string, unknown>)[k])) ||
      (x.updated_at !== null && typeof x.updated_at !== "string"))
    throw new ReviewerApiError(502, "Invalid persisted workspace.");
  return { state: x.state as unknown as ReconState, revision: x.revision, updated_at: x.updated_at };
}
export function parseSaved(x: unknown, previous: number): Saved {
  if (!record(x) || !validRevision(x.revision) || x.revision !== previous + 1 || typeof x.updated_at !== "string")
    throw new ReviewerApiError(502, "Invalid workspace save acknowledgement.");
  return { revision: x.revision, updated_at: x.updated_at };
}
export async function reviewerConfigured() {
  const x = await read("/api/reviewer-status");
  return record(x) && x.configured === true;
}
export async function reviewerSession() { return parseSession(await read("/api/reviewer/session")); }
export async function readWorkspace(signal?: AbortSignal) { return parseWorkspace(await read("/api/reviewer/workspace", { signal })); }
export async function writeWorkspace(state: ReconState, revision: number, signal?: AbortSignal) {
  return parseSaved(await read("/api/reviewer/workspace", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ state, revision }), signal }), revision);
}
