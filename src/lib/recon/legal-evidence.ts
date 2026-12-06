/** Legal research is external/world evidence, never project compliance or authority. */
const SCHEMA = "juss/legal-evidence-receipt@v1";
const KEYS = [
  "schema",
  "project",
  "source",
  "researchStatus",
  "fingerprint",
  "freshness",
  "observedAt",
  "authorizing",
  "complianceVerified",
];
const STATUSES = [
  "VERIFIED_SOURCES",
  "PARTIAL",
  "JURISDICTION UNKNOWN",
  "LIVE_RETRIEVAL_UNAVAILABLE",
];
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
const SHA = /^[a-f0-9]{64}$/;
export type LegalEvidenceReceipt = {
  schema: typeof SCHEMA;
  project: string;
  source: "truth-weaver";
  researchStatus: string;
  fingerprint: string;
  freshness: "FRESH" | "STALE" | "UNBOUND";
  observedAt: string;
  authorizing: false;
  complianceVerified: false;
};
function parseReceipt(
  input: unknown,
  project: string,
  nowMs: number,
): LegalEvidenceReceipt | null {
  if (
    !Number.isSafeInteger(nowMs) ||
    nowMs <= 0 ||
    typeof project !== "string" ||
    !/^[a-z0-9][a-z0-9-]{0,79}$/.test(project) ||
    !input ||
    typeof input !== "object" ||
    Array.isArray(input)
  )
    return null;
  const raw = input as Record<string, unknown>;
  if (
    Object.keys(raw).length !== KEYS.length ||
    KEYS.some((k) => !Object.hasOwn(raw, k)) ||
    raw["schema"] !== SCHEMA ||
    raw["source"] !== "truth-weaver" ||
    raw["project"] !== project ||
    raw["authorizing"] !== false ||
    raw["complianceVerified"] !== false ||
    typeof raw["researchStatus"] !== "string" ||
    !STATUSES.includes(raw["researchStatus"]) ||
    typeof raw["fingerprint"] !== "string" ||
    !SHA.test(raw["fingerprint"]) ||
    /^0+$/.test(raw["fingerprint"]) ||
    typeof raw["freshness"] !== "string" ||
    !["FRESH", "STALE", "UNBOUND"].includes(raw["freshness"]) ||
    typeof raw["observedAt"] !== "string"
  )
    return null;
  const observed = Date.parse(raw["observedAt"]);
  if (
    !Number.isFinite(observed) ||
    observed <= 0 ||
    observed > nowMs ||
    new Date(observed).toISOString() !== raw["observedAt"]
  )
    return null;
  return {
    schema: SCHEMA,
    project,
    source: "truth-weaver",
    researchStatus: raw["researchStatus"],
    fingerprint: raw["fingerprint"],
    freshness: raw["freshness"] as LegalEvidenceReceipt["freshness"],
    observedAt: raw["observedAt"],
    authorizing: false,
    complianceVerified: false,
  };
}
function fresh(receipt: LegalEvidenceReceipt, nowMs: number) {
  return (
    receipt.freshness === "FRESH" &&
    nowMs - Date.parse(receipt.observedAt) <= MAX_AGE_MS
  );
}
const limitations = {
  provenanceVerified: false,
  complianceVerified: false,
  authorizing: false,
  mutationAuthorized: false,
} as const;
export function compareLegalEvidence(
  input: unknown,
  project: string,
  expectedFingerprint: string,
  nowMs: number,
) {
  const receipt = parseReceipt(input, project, nowMs);
  const state =
    !receipt ||
    typeof expectedFingerprint !== "string" ||
    !SHA.test(expectedFingerprint) ||
    /^0+$/.test(expectedFingerprint)
      ? "invalid_receipt"
      : !fresh(receipt, nowMs)
        ? "stale_receipt"
        : receipt.researchStatus !== "VERIFIED_SOURCES"
          ? "insufficient_research"
          : receipt.fingerprint !== expectedFingerprint
            ? "fingerprint_mismatch"
            : "fingerprint_match";
  const truthState =
    state === "fingerprint_match"
      ? "INFERRED"
      : state === "insufficient_research"
        ? "UNKNOWN"
        : "BLOCKED";
  return Object.freeze({ state, truthState, receipt, ...limitations });
}
