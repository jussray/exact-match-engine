import { createFileRoute, Link } from "@tanstack/react-router";
import { useRecon } from "@/lib/recon/store";
import { Tag, TruthBadge } from "@/components/recon/StateBadge";
export const Route = createFileRoute("/claims/")({ component: ClaimsPage });
function ClaimsPage() {
  const { state, ready, canReview } = useRecon();
  if (!ready)
    return (
      <p className="text-sm text-muted-foreground">
        Loading reviewer workspace…
      </p>
    );
  if (!canReview)
    return (
      <div className="panel max-w-xl space-y-3 p-5">
        <h1 className="text-xl font-bold">Reviewer workspace</h1>
        <p className="text-sm text-muted-foreground">
          Claims are stored in the reviewer database workspace and are not
          loaded for signed-out visitors.
        </p>
        <Link
          to="/admin/login"
          className="inline-flex rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
        >
          Reviewer login
        </Link>
      </div>
    );
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Claims</h1>
        <Link
          to="/claims/new"
          className="rounded bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
        >
          New claim
        </Link>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {state.claims.map((c) => (
          <li key={c.id}>
            <Link
              to="/claims/$claimId"
              params={{ claimId: c.id }}
              className="panel block h-full space-y-2 p-4 transition-colors hover:border-primary/60"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-sm font-medium">{c.statement}</span>
                <TruthBadge state={c.truth_state} />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <Tag>scope: {c.scope}</Tag>
                <Tag>domain: {c.evidence_domain}</Tag>
                <Tag>lane: {c.lane}</Tag>
                <Tag>expects: {c.expected_version}</Tag>
              </div>
              <p className="text-[11px] text-muted-foreground">
                key: {c.reconciliation_key}
              </p>
            </Link>
          </li>
        ))}
      </ul>
      {state.claims.length === 0 && (
        <p className="text-sm text-muted-foreground">No claims yet.</p>
      )}
    </div>
  );
}
