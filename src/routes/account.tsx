import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

export const Route = createFileRoute("/account")({
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  component: Account,
});

function Account() {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const user = auth.user;
  if (!user || !supabase) return null;
  const client = supabase;
  const subscribed = user.user_metadata["exact_match_newsletter_v1"] === true;
  return (
    <section className="panel mx-auto max-w-lg space-y-5 p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">
        Exact Match Engine
      </p>
      <h1 className="text-2xl font-bold">Your account</h1>
      <p className="break-all">{user.email}</p>
      <p>Newsletter: {subscribed ? "Opted in" : "Not opted in"}</p>
      <p className="text-sm text-muted-foreground">
        Optional product news from Exact Match Engine. You can change your
        preference anytime. Signing up does not subscribe you.
      </p>
      <Button
        type="button"
        variant="outline"
        disabled={busy || !user.email_confirmed_at}
        onClick={async () => {
          setBusy(true);
          setMessage("");
          try {
            const { error } = await client.auth.updateUser({
              data: { exact_match_newsletter_v1: !subscribed },
            });
            if (error) throw error;
            setMessage(
              subscribed
                ? "Newsletter preference turned off."
                : "Newsletter preference saved.",
            );
          } catch {
            setMessage("Your preference could not be saved. Please try again.");
          } finally {
            setBusy(false);
          }
        }}
      >
        {subscribed ? "Opt out" : "Opt in"}
      </Button>
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        onClick={() =>
          void auth
            .signOut()
            .catch(() => setMessage("Could not sign out. Try again."))
        }
      >
        Sign out
      </Button>
      {message && <p role="status">{message}</p>}
    </section>
  );
}
