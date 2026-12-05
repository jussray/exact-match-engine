import { createFileRoute } from "@tanstack/react-router";
import { Tag } from "@/components/recon/StateBadge";
import { useRecon } from "@/lib/recon/store";
export const Route = createFileRoute("/attacks")({ component: AttacksPage });
function AttacksPage() {
  const { state, resolveAttack } = useRecon();
  const sorted = [...state.attacks].sort(
    (a, b) => b.priority_score - a.priority_score || a.id.localeCompare(b.id),
  );
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Attack queue</h1>
      <p className="text-sm text-muted-foreground">
        Every independent blocker is its own card. Attacks are read-only
        questions.
      </p>
      <ul className="grid gap-3">
        {sorted.map((a) => (
          <li key={a.id} className="panel space-y-2 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">{a.id}</span>
              <div className="flex flex-wrap gap-1.5">
                <Tag>{a.attack_class}</Tag>
                <Tag>priority {a.priority_score}</Tag>
                <Tag>{a.status}</Tag>
              </div>
            </div>
            <p className="text-sm font-medium">{a.question}</p>
            <p className="text-xs text-muted-foreground">
              Required: {a.required_evidence}
            </p>
            {a.status === "open" && (
              <button
                onClick={() => resolveAttack(a.id)}
                className="rounded border border-border px-3 py-1.5 text-xs hover:bg-secondary"
              >
                Mark resolved
              </button>
            )}
          </li>
        ))}
      </ul>
      {state.attacks.length === 0 && (
        <p className="text-sm text-muted-foreground">No open attacks.</p>
      )}
    </div>
  );
}
