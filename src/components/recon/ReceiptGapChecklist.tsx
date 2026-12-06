import { reviewerHeaders } from "@/lib/reviewer-headers";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { generateEvidenceChecklist } from "@/lib/recon/ai-checklist.functions";
import type { ReconciliationReceipt } from "@/lib/recon/types";
export function ReceiptGapChecklist({
  receipts,
}: {
  receipts: ReconciliationReceipt[];
}) {
  const run = useServerFn(generateEvidenceChecklist);
  const open = receipts.filter((r) => r.result !== "match");
  const [id, setId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [items, setItems] = useState<
    Awaited<ReturnType<typeof run>>["items"] | null
  >(null);
  if (!open.length) return null;
  const selected = open.find((r) => r.id === id) ?? open[0]!;
  return (
    <section
      className="space-y-3 border-t border-border pt-5"
      aria-labelledby="gap-heading"
    >
      <h2 id="gap-heading" className="text-sm font-semibold">
        Evidence-collection checklist
      </h2>
      <div className="flex flex-wrap items-end gap-2">
        <label className="text-xs text-muted-foreground">
          Unresolved receipt
          <select
            className="mt-1 block rounded border border-input bg-background px-3 py-2 text-sm text-foreground"
            value={selected.id}
            onChange={(e) => {
              setId(e.target.value);
              setItems(null);
            }}
          >
            {open.map((r) => (
              <option key={r.id} value={r.id}>
                {r.result} · {r.field ?? "version"} · {r.id.slice(0, 8)}
              </option>
            ))}
          </select>
        </label>
        <Button
          type="button"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            setError("");
            setItems(null);
            try {
              const r = selected;
              const out = await run({
                headers: await reviewerHeaders(),
                data: {
                  receipt: {
                    result: r.result as Exclude<typeof r.result, "match">,
                    truth_state: r.truth_state,
                    subject: r.subject,
                    expected_version: r.expected_version,
                    observed_version: r.observed_version,
                    evidence_domain: r.evidence_domain,
                    next_gate: r.next_gate,
                    field: r.field,
                    expected_field_value: r.expected_field_value,
                    observed_field_value: r.observed_field_value,
                    witness_provider: r.witness_provider,
                    witness_class: r.witness_class,
                    witness_scope: r.witness_scope,
                  },
                },
              });
              setItems([...out.items].sort((a, b) => a.priority - b.priority));
            } catch (e) {
              setError(
                e instanceof Error
                  ? e.message
                  : "Checklist could not be generated.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Generating…" : "Generate checklist"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        AI suggestions only. They never change the receipt, claim status, or
        certify a match.
      </p>
      <div aria-live="polite">
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        {items && (
          <ol className="space-y-2 text-xs" data-testid="gap-checklist">
            {items.map((it, i) => (
              <li key={i} className="panel p-3">
                <span className="font-bold text-primary">P{it.priority}</span>{" "}
                {it.gap}
                <div className="text-muted-foreground">
                  Collect: {it.evidence_to_collect}
                </div>
                <div className="text-muted-foreground">
                  Witness: {it.suggested_witness}
                </div>
              </li>
            ))}
            {!items.length && (
              <li className="text-muted-foreground">No gaps identified.</li>
            )}
          </ol>
        )}
      </div>
    </section>
  );
}
