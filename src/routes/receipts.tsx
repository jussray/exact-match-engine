import { createFileRoute } from "@tanstack/react-router";
import { Tag, TruthBadge } from "@/components/recon/StateBadge";
import { useRecon } from "@/lib/recon/store";
export const Route = createFileRoute("/receipts")({ component: ReceiptsPage });
function ReceiptsPage() {
  const { state } = useRecon();
  const receipts = [...state.receipts].sort((a, b) =>
    b.created_at.localeCompare(a.created_at),
  );
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Receipts ledger</h1>
      <p className="text-sm text-muted-foreground">
        One receipt per independent finding. Receipt ids are derived from the
        reconciliation key and observed facts.
      </p>
      <ul className="grid gap-3" data-testid="receipt-list">
        {receipts.map((r) => (
          <li key={r.id} className="panel space-y-2 p-4" data-testid="receipt">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <code className="text-xs text-primary">{r.id}</code>
              <div className="flex flex-wrap items-center gap-1.5">
                <Tag>{r.result}</Tag>
                <TruthBadge state={r.truth_state} />
              </div>
            </div>
            <p className="text-sm">{r.subject}</p>
            <div className="flex flex-wrap gap-1.5">
              <Tag>expected: {r.expected_version}</Tag>
              <Tag>observed: {r.observed_version || "none"}</Tag>
              <Tag>domain: {r.evidence_domain}</Tag>
              <Tag>rule: {r.rule_id}</Tag>
            </div>
            <p className="text-[11px] text-muted-foreground">
              {r.created_at} · next gate: {r.next_gate || "—"} · authorizing:
              false
            </p>
          </li>
        ))}
      </ul>
      {receipts.length === 0 && (
        <p className="text-sm text-muted-foreground">
          No receipts yet. Reconcile a claim.
        </p>
      )}
    </div>
  );
}
