import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { useRecon } from "@/lib/recon/store";
import type { EvidenceDomain } from "@/lib/recon/types";
const field =
  "w-full rounded border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground";
export function EvidenceForm({
  claimId,
  lockClaim,
}: {
  claimId?: string;
  lockClaim?: boolean;
}) {
  const { state, addEvidence, ready, canMutate } = useRecon();
  const [form, setForm] = useState({
    claim_id: claimId ?? state.claims[0]?.id ?? "",
    domain: "project" as EvidenceDomain,
    kind: "",
    description: "",
    reference: "",
    observed_version: "",
  });
  const set = (k: keyof typeof form, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));
  if (!ready)
    return (
      <p className="text-xs text-muted-foreground">
        Loading reviewer workspace…
      </p>
    );
  if (!canMutate)
    return (
      <div className="panel p-4 text-xs">
        <p className="font-semibold">Reviewer authorization required</p>
        <p className="mt-1 text-muted-foreground">
          Evidence writes are disabled until the reviewer database workspace is
          authenticated and loaded.
        </p>
        <Link
          to="/admin/login"
          className="mt-2 inline-flex text-primary underline"
        >
          Reviewer login
        </Link>
      </div>
    );
  const target = state.claims.find((c) => c.id === (claimId ?? form.claim_id));
  return (
    <form
      className="panel grid gap-4 p-4 sm:grid-cols-2"
      aria-label="Attach evidence"
      onSubmit={(e) => {
        e.preventDefault();
        if (!target) return;
        try {
          addEvidence({
            claim_id: target.id,
            domain: form.domain,
            kind: form.kind,
            description: form.description,
            reference: form.reference,
            observed_version: form.observed_version,
            reconciliation_key: target.reconciliation_key,
            provider: "manual",
            verification_class: "manual",
            scope: target.scope,
            witness_type: form.kind,
          });
          toast.success("Evidence attached. Reconcile to produce a receipt.");
          setForm((f) => ({
            ...f,
            kind: "",
            description: "",
            reference: "",
            observed_version: "",
          }));
        } catch (err) {
          toast.error(
            err instanceof Error ? err.message : "Evidence write failed",
          );
        }
      }}
    >
      {!lockClaim && (
        <label className="sm:col-span-2 space-y-1 text-xs">
          <span className="text-muted-foreground">Claim</span>
          <select
            className={field}
            value={form.claim_id}
            onChange={(e) => set("claim_id", e.target.value)}
          >
            {state.claims.map((c) => (
              <option key={c.id} value={c.id}>
                {c.statement}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="space-y-1 text-xs">
        <span className="text-muted-foreground">Evidence domain</span>
        <select
          className={field}
          value={form.domain}
          onChange={(e) => set("domain", e.target.value)}
        >
          <option value="project">project</option>
          <option value="world">world</option>
        </select>
      </label>
      <label className="space-y-1 text-xs">
        <span className="text-muted-foreground">Kind</span>
        <input
          className={field}
          required
          value={form.kind}
          onChange={(e) => set("kind", e.target.value)}
          placeholder="repository tag / runtime probe"
        />
      </label>
      <label className="space-y-1 text-xs">
        <span className="text-muted-foreground">Observed version</span>
        <input
          className={field}
          required
          value={form.observed_version}
          onChange={(e) => set("observed_version", e.target.value)}
          placeholder="v2.4.1"
        />
      </label>
      <label className="space-y-1 text-xs">
        <span className="text-muted-foreground">Reference</span>
        <input
          className={field}
          required
          value={form.reference}
          onChange={(e) => set("reference", e.target.value)}
          placeholder="repo://main/tags/v2.4.1"
        />
      </label>
      <label className="sm:col-span-2 space-y-1 text-xs">
        <span className="text-muted-foreground">Description</span>
        <input
          className={field}
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </label>
      <div className="sm:col-span-2">
        <p className="mb-3 text-xs text-muted-foreground">
          Manual evidence is unverified. An identical value cannot certify
          MATCH; use an independent witness.
        </p>
        <button
          type="submit"
          disabled={!target}
          className="rounded bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"
        >
          Attach evidence
        </button>
      </div>
    </form>
  );
}
