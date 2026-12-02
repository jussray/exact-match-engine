import { useState } from "react";
import type { Claim, EvidenceDomain, Scope } from "@/lib/recon/types";
const scopes: Scope[] = [
  "component",
  "repository",
  "merge",
  "deployment",
  "runtime",
  "external_effect",
];
const domains: EvidenceDomain[] = ["project", "world"];
export type ClaimDraft = Omit<Claim, "id" | "created_at" | "truth_state">;
const field =
  "w-full rounded border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground";
export function ClaimForm({
  initial,
  submitLabel,
  onSubmit,
}: {
  initial?: Partial<ClaimDraft>;
  submitLabel: string;
  onSubmit: (draft: ClaimDraft) => void;
}) {
  const [draft, setDraft] = useState<ClaimDraft>({
    statement: initial?.statement ?? "",
    scope: initial?.scope ?? "repository",
    evidence_domain: initial?.evidence_domain ?? "project",
    lane: initial?.lane ?? "",
    expected_version: initial?.expected_version ?? "",
    reconciliation_key: initial?.reconciliation_key ?? "",
    depends_on: initial?.depends_on ?? [],
    next_gate: initial?.next_gate ?? "",
  });
  const set = <K extends keyof ClaimDraft>(k: K, v: ClaimDraft[K]) =>
    setDraft((d) => ({ ...d, [k]: v }));
  return (
    <form
      className="panel grid gap-4 p-4 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(draft);
      }}
    >
      <label className="sm:col-span-2 space-y-1 text-xs">
        <span className="text-muted-foreground">Statement</span>
        <input
          className={field}
          required
          value={draft.statement}
          onChange={(e) => set("statement", e.target.value)}
          placeholder="Auth gate ships at v2.4.1 in the repository"
        />
      </label>
      <label className="space-y-1 text-xs">
        <span className="text-muted-foreground">Scope</span>
        <select
          className={field}
          value={draft.scope}
          onChange={(e) => set("scope", e.target.value as Scope)}
        >
          {scopes.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-xs">
        <span className="text-muted-foreground">Evidence domain</span>
        <select
          className={field}
          value={draft.evidence_domain}
          onChange={(e) =>
            set("evidence_domain", e.target.value as EvidenceDomain)
          }
        >
          {domains.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      </label>
      <label className="space-y-1 text-xs">
        <span className="text-muted-foreground">Lane</span>
        <input
          className={field}
          value={draft.lane}
          onChange={(e) => set("lane", e.target.value)}
        />
      </label>
      <label className="space-y-1 text-xs">
        <span className="text-muted-foreground">Expected version</span>
        <input
          className={field}
          required
          value={draft.expected_version}
          onChange={(e) => set("expected_version", e.target.value)}
          placeholder="v2.4.1"
        />
      </label>
      <label className="space-y-1 text-xs">
        <span className="text-muted-foreground">Reconciliation key</span>
        <input
          className={field}
          required
          value={draft.reconciliation_key}
          onChange={(e) => set("reconciliation_key", e.target.value)}
          placeholder="auth-gate/repo"
        />
      </label>
      <label className="space-y-1 text-xs">
        <span className="text-muted-foreground">Next gate</span>
        <input
          className={field}
          value={draft.next_gate}
          onChange={(e) => set("next_gate", e.target.value)}
          placeholder="Human review before release"
        />
      </label>
      <label className="sm:col-span-2 space-y-1 text-xs">
        <span className="text-muted-foreground">
          Depends on (comma separated claim ids)
        </span>
        <input
          className={field}
          value={draft.depends_on.join(", ")}
          onChange={(e) =>
            set(
              "depends_on",
              e.target.value
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean),
            )
          }
        />
      </label>
      <div className="sm:col-span-2">
        <button
          type="submit"
          className="rounded bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
