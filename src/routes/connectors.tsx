import { createFileRoute } from "@tanstack/react-router";
import { ArrowUpRight, Cable, CircleDot } from "lucide-react";
import { CONNECTORS, connectorStatus } from "@/lib/recon/witness";
export const Route = createFileRoute("/connectors")({ component: Connectors });
function Connectors() {
  return (
    <div className="space-y-8">
      <div className="border-b border-border pb-6">
        <p className="text-xs uppercase text-primary">Witness network / 01</p>
        <h1 className="mt-3 font-display text-4xl">Connector Center</h1>
        <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
          Only direct, independently observed values can certify a match.
          Discovery and explanation never self-certify.
        </p>
      </div>
      <div
        className="grid gap-px overflow-hidden border border-border bg-border md:grid-cols-2"
        data-testid="connector-list"
      >
        {CONNECTORS.map((c, i) => (
          <article
            key={c.id}
            className="bg-background p-6 min-h-44 flex flex-col justify-between"
          >
            <div className="flex justify-between gap-4">
              <div className="flex items-center gap-3">
                <Cable
                  size={18}
                  className={i < 3 ? "text-primary" : "text-observed"}
                />
                <h2 className="font-semibold">{c.name}</h2>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                <CircleDot size={11} className="text-unknown" />
                {connectorStatus(c.mode)}
              </span>
            </div>
            <p className="mt-6 text-xs text-muted-foreground">{c.role}</p>
            {c.id === "github" ? (
              <p className="mt-3 text-xs text-primary">
                Public branch-head read available in claim detail{" "}
                <ArrowUpRight className="inline" size={12} />
              </p>
            ) : (
              <p className="mt-3 text-xs text-muted-foreground">
                {c.mode === "custom"
                  ? "Requires a server-side endpoint and secret. No connection configured."
                  : c.mode === "setup"
                    ? "Requires an authorized connection before observations can be fetched."
                    : "No deterministic witness read is active in this module."}
              </p>
            )}
          </article>
        ))}
      </div>
      <p className="border-l-2 border-primary pl-4 text-xs text-muted-foreground">
        Available does not mean connected. Browser-entered evidence is marked
        manual, even if its reference points to a provider.
      </p>
    </div>
  );
}
