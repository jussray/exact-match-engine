import { reviewerHeaders } from "@/lib/reviewer-headers";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { readGitHubHead } from "@/lib/recon/github.functions";
import { useRecon } from "@/lib/recon/store";
import { Button } from "@/components/ui/button";
export function GitHubWitness({ claimId }: { claimId: string }) {
  const read = useServerFn(readGitHubHead);
  const { state, addEvidence } = useRecon();
  const [repo, setRepo] = useState("");
  const [branch, setBranch] = useState("main");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const claim = state.claims.find((c) => c.id === claimId);
  if (claim?.scope !== "repository") return null;
  return (
    <form
      className="border-t border-border pt-4 space-y-3"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!claim) return;
        const parts = repo
          .trim()
          .replace(/^https:\/\/github\.com\//, "")
          .replace(/\.git$/, "")
          .split("/");
        if (parts.length !== 2) {
          setError("Enter a public repository as owner/repo.");
          return;
        }
        setBusy(true);
        setError("");
        try {
          const result = await read({
            headers: await reviewerHeaders(),
            data: { owner: parts[0], repo: parts[1], branch },
          });
          addEvidence({
            claim_id: claim.id,
            domain: "project",
            kind: "GitHub branch head",
            description: `Direct read of ${repo} at ${branch}`,
            reference: result.source,
            observed_version: result.sha,
            reconciliation_key: claim.reconciliation_key,
            provider: "github",
            retrieved_at: result.retrieved_at,
            as_of: result.retrieved_at,
            scope: "repository",
            witness_type: "branch head SHA",
            verification_class: "authoritative",
          });
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "GitHub observation failed.",
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <h3 className="text-xs font-semibold uppercase text-primary">
        Independent witness / GitHub branch head
      </h3>
      <div className="grid gap-2 sm:grid-cols-[1fr_160px_auto]">
        <label className="text-xs text-muted-foreground">
          Public repository
          <input
            required
            value={repo}
            onChange={(e) => setRepo(e.target.value)}
            placeholder="owner/repo"
            className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-foreground"
          />
        </label>
        <label className="text-xs text-muted-foreground">
          Branch
          <input
            required
            value={branch}
            onChange={(e) => setBranch(e.target.value)}
            className="mt-1 w-full rounded border border-input bg-background px-3 py-2 text-foreground"
          />
        </label>
        <Button type="submit" disabled={busy || !claim} className="self-end">
          {busy ? "Reading…" : "Read head SHA"}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Read-only public branch observation. Compare a claimed SHA with this
        exact head SHA; no repository writes.
      </p>
    </form>
  );
}
