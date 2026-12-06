import { reviewerHeaders } from "@/lib/reviewer-headers";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Button } from "@/components/ui/button";
import { reviewClaimEvidence } from "@/lib/recon/ai-review.functions";
import type { Claim, Evidence } from "@/lib/recon/types";
type FindingStatus = "open" | "addressed" | "dismissed" | "follow-up";
export function ClaimAiReview({
  claim,
  evidence,
}: {
  claim: Claim;
  evidence: Evidence[];
}) {
  const review = useServerFn(reviewClaimEvidence);
  const [result, setResult] = useState<Awaited<
    ReturnType<typeof review>
  > | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [findingStatuses, setFindingStatuses] = useState<
    Record<string, FindingStatus>
  >({});
  const snapshot = JSON.stringify([
    claim.statement,
    claim.expected_version,
    claim.scope,
    claim.evidence_domain,
    evidence,
  ]);
  useEffect(() => {
    setResult(null);
    setError("");
    setFindingStatuses({});
  }, [snapshot]);
  return (
    <section
      className="space-y-3 border-t border-border pt-5"
      aria-labelledby="ai-review-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="ai-review-heading" className="text-sm font-semibold">
          AI review for humans
        </h2>
        <Button
          type="button"
          disabled={busy || evidence.length === 0}
          onClick={async () => {
            setBusy(true);
            setError("");
            setResult(null);
            setFindingStatuses({});
            try {
              const next = await review({
                headers: await reviewerHeaders(),
                data: {
                  claim: {
                    statement: claim.statement,
                    expected_version: claim.expected_version,
                    scope: claim.scope,
                    evidence_domain: claim.evidence_domain,
                  },
                  evidence: evidence.map((item) => ({
                    kind: item.kind,
                    description: item.description,
                    reference: item.reference,
                    observed_version: item.observed_version,
                    domain: item.domain,
                    scope: item.scope,
                    verification_class: item.verification_class,
                  })),
                },
              });
              setResult(next);
            } catch (cause) {
              setError(
                cause instanceof Error
                  ? cause.message
                  : "The review could not be completed.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? "Reviewing…" : "Review claim and evidence"}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        AI observations are suggestions for a reviewer, not evidence, a
        reconciliation result, or approval.
      </p>
      {!evidence.length && (
        <p className="text-xs text-muted-foreground">
          Attach evidence before requesting a review.
        </p>
      )}
      <div aria-live="polite" aria-atomic="true">
        {busy && (
          <p className="text-xs text-muted-foreground">Review in progress.</p>
        )}
        {error && (
          <p role="alert" className="text-xs text-destructive">
            {error}
          </p>
        )}
        {result && (
          <div
            className="grid gap-5 border-l-2 border-observed pl-4 sm:grid-cols-3"
            data-testid="ai-review-result"
          >
            {(
              [
                ["Supporting details", result.supporting_details],
                ["Contradictions", result.contradictions],
                ["Human follow-up questions", result.follow_up_questions],
              ] as const
            ).map(([heading, items]) => (
              <div key={heading}>
                <h3 className="text-xs font-semibold text-observed">
                  {heading}
                </h3>
                {items.length ? (
                  <ul className="mt-2 list-disc space-y-2 pl-4 text-xs leading-5">
                    {items.map((item, index) => {
                      const key = `${heading}:${index}`;
                      return (
                        <li key={key} className="space-y-1">
                          <p>{item}</p>
                          <label className="block text-muted-foreground">
                            Review status
                            <select
                              aria-label={`Review status for ${heading.toLowerCase()} ${index + 1}`}
                              className="ml-2 border border-input bg-background px-2 py-1 text-foreground"
                              value={findingStatuses[key] ?? "open"}
                              onChange={(event) =>
                                setFindingStatuses((previous) => ({
                                  ...previous,
                                  [key]: event.target.value as FindingStatus,
                                }))
                              }
                            >
                              <option value="open">Open</option>
                              <option value="addressed">Addressed</option>
                              <option value="dismissed">Dismissed</option>
                              <option value="follow-up">Needs follow-up</option>
                            </select>
                          </label>
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-muted-foreground">
                    None identified.
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
