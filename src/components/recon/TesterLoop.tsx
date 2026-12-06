import { toast } from "sonner";
import { useRecon } from "@/lib/recon/store";
import { buildCompletionPayload, getSessionId } from "@/lib/recon/completion";

const steps = [
  "Create or select a claim",
  "Attach evidence",
  "Run reconciliation",
  "Produce a receipt",
  "Copy or download the completion receipt",
];

export function TesterLoop() {
  const { sessionRun } = useRecon();
  const done = !!sessionRun && sessionRun.receipts.length > 0;
  const payload = () =>
    sessionRun
      ? buildCompletionPayload(sessionRun.receipts as never, {
          session_id: getSessionId(),
          completed_at: sessionRun.completed_at,
        })
      : null;

  return (
    <section className="panel space-y-3 p-4" data-testid="tester-loop">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold">Verification loop</h2>
        <span className="text-[11px] text-muted-foreground">
          {done ? "step 5 of 5" : "receipt required before completion"}
        </span>
      </div>
      <ol className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-5">
        {steps.map((s, i) => (
          <li key={s} className="rounded border border-border px-2 py-1.5">
            <span className="text-primary">{i + 1}.</span> {s}
          </li>
        ))}
      </ol>
      {done ? (
        <p
          className="text-xs font-semibold text-verified"
          data-testid="loop-complete"
        >
          Verification loop complete · completion receipt is ready.
        </p>
      ) : (
        <p
          className="text-xs text-muted-foreground"
          data-testid="loop-incomplete"
        >
          Not complete. Run a reconciliation in this reviewer session to produce
          a receipt.
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          data-testid="copy-completion"
          disabled={!done}
          onClick={async () => {
            const receipt = payload();
            if (!receipt) return;
            const text = JSON.stringify(receipt, null, 2);
            try {
              await navigator.clipboard.writeText(text);
              toast.success("Completion receipt copied.");
            } catch {
              toast.error("Clipboard blocked — use download instead.");
            }
          }}
          className="rounded bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-50"
        >
          Copy completion receipt
        </button>
        <button
          type="button"
          data-testid="download-completion"
          disabled={!done}
          onClick={() => {
            const receipt = payload();
            if (!receipt) return;
            const blob = new Blob([JSON.stringify(receipt, null, 2)], {
              type: "application/json",
            });
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");
            a.href = url;
            a.download = "exact-match-completion.json";
            a.click();
            URL.revokeObjectURL(url);
          }}
          className="rounded border border-border px-3 py-1.5 text-xs font-semibold disabled:opacity-50"
        >
          Download completion receipt (.json)
        </button>
      </div>
      <p className="text-[11px] text-muted-foreground">
        The receipt carries only non-secret proof fields. It is non-authorizing
        and does not prove identity.
      </p>
    </section>
  );
}
