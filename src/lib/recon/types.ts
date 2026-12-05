export type TruthState =
  "VERIFIED" | "INFERRED" | "UNKNOWN" | "BLOCKED" | "SUPERSEDED";
export type Scope =
  | "component"
  | "repository"
  | "merge"
  | "deployment"
  | "runtime"
  | "external_effect";
export type EvidenceDomain = "project" | "world";
export type ConflictType =
  "exact_version_mismatch" | "missing_evidence" | "none";
export type AttackClass =
  | "version"
  | "missing_evidence"
  | "scope_promotion"
  | "authority"
  | "freshness";
export type CookieStatus = "current" | "stale" | "superseded" | "blocked";

export interface Claim {
  id: string;
  statement: string;
  truth_state: TruthState;
  scope: Scope;
  evidence_domain: EvidenceDomain;
  lane: string;
  expected_version: string;
  reconciliation_key: string;
  depends_on: string[];
  next_gate: string;
  created_at: string;
  updated_at?: string;
}
export interface Evidence {
  id: string;
  claim_id: string;
  domain: EvidenceDomain;
  kind: string;
  description: string;
  reference: string;
  observed_version: string;
  observed_at: string;
  reconciliation_key: string;
  provider?: string;
  retrieved_at?: string;
  as_of?: string;
  scope?: string;
  witness_type?: string;
  verification_class?: "authoritative" | "manual" | "discovery";
}
export interface ContinuityRecord {
  id: string;
  reconciliation_key: string;
  claim_id: string;
  subject: string;
  expected_version: string;
  observed_version: string;
  conflict_type: ConflictType;
  observed_state: TruthState;
  evidence_refs: string[];
  next_gate: string;
  observed_at: string;
}
export interface AttackCard {
  id: string;
  reconciliation_key: string;
  claim_id: string;
  claim_under_attack: string;
  attack_class: AttackClass;
  question: string;
  required_evidence: string;
  pass_condition: string;
  fail_condition: string;
  blocked_condition: string;
  authority: "read_only" | "requires_permission";
  priority_score: number;
  status: "open" | "resolved";
  created_at: string;
}
export interface ContinuityCookie {
  id: string;
  reconciliation_key: string;
  subject: string;
  expected_version: string;
  observed_version: string;
  evidence_fingerprint: string;
  status: CookieStatus;
  invalidation_reason: string;
  authorizing: false;
  standing_merge_authority: false;
  approval_carry_forward: false;
  observed_at: string;
  next_gate: string;
}
export interface ReconciliationRule {
  id: string;
  name: string;
  description: string;
  applies_to_scope: Scope | "any";
  on_exact_match: TruthState;
  on_mismatch: TruthState;
  on_missing_evidence: Extract<TruthState, "UNKNOWN" | "BLOCKED">;
  world_evidence_can_verify_project: false;
}
export type ReceiptResult =
  | "match"
  | "exact_version_mismatch"
  | "missing_evidence"
  | "scope_separation_violation"
  | "stale_evidence"
  | "unverified_witness";
export interface ReconciliationReceipt {
  id: string;
  run_id: string;
  reconciliation_key: string;
  claim_id: string;
  subject: string;
  result: ReceiptResult;
  truth_state: TruthState;
  expected_version: string;
  observed_version: string;
  evidence_domain: EvidenceDomain | "none";
  evidence_refs: string[];
  attack_id: string | null;
  cookie_id: string;
  continuity_id: string;
  rule_id: string;
  next_gate: string;
  created_at: string;
  authorizing: false;
  field?: string;
  expected_field_value?: string;
  observed_field_value?: string;
  witness_provider?: string;
  witness_source?: string;
  witness_retrieved_at?: string;
  witness_as_of?: string;
  witness_class?: string;
  witness_scope?: string;
  witness_type?: string;
  witness_raw_value?: string;
  witness_normalized_value?: string;
  witness_confidence?: "direct" | "reported";
}
export interface ReconciliationRun {
  id: string;
  claim_id: string;
  reconciliation_key: string;
  started_at: string;
  receipt_ids: string[];
  resulting_truth_state: TruthState;
}
export interface ReconOutcome {
  run: ReconciliationRun;
  receipts: ReconciliationReceipt[];
  continuity: ContinuityRecord[];
  cookies: ContinuityCookie[];
  attacks: AttackCard[];
  claim_truth_state: TruthState;
}
export interface ReconState {
  claims: Claim[];
  evidence: Evidence[];
  receipts: ReconciliationReceipt[];
  runs: ReconciliationRun[];
  continuity: ContinuityRecord[];
  cookies: ContinuityCookie[];
  attacks: AttackCard[];
  rules: ReconciliationRule[];
}
