import { createFileRoute } from "@tanstack/react-router";
import { CookieBadge, Tag } from "@/components/recon/StateBadge";
import { useRecon } from "@/lib/recon/store";
export const Route = createFileRoute("/continuity")({
  component: ContinuityPage,
});
function ContinuityPage() {
  const { state } = useRecon();
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Continuity</h1>
      <p className="text-sm text-muted-foreground">
        Cookies and fingerprints are state markers only, never authority.
      </p>
      <h2 className="text-sm font-semibold">Cookies</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {state.cookies.map((c) => (
          <li key={c.id} className="panel space-y-2 p-4">
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs text-muted-foreground">{c.id}</span>
              <CookieBadge status={c.status} />
            </div>
            <p className="text-sm">{c.subject}</p>
            <div className="flex flex-wrap gap-1.5">
              <Tag>expected: {c.expected_version || "—"}</Tag>
              <Tag>observed: {c.observed_version || "—"}</Tag>
              <Tag>authorizing: false</Tag>
            </div>
            {c.invalidation_reason && (
              <p className="text-xs text-blocked">{c.invalidation_reason}</p>
            )}
          </li>
        ))}
      </ul>
      {state.cookies.length === 0 && (
        <p className="text-sm text-muted-foreground">No cookies yet.</p>
      )}
    </div>
  );
}
