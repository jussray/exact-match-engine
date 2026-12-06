import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { ScanLine } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";

const input =
  "mt-2 w-full rounded border border-input bg-background px-3 py-3 text-sm";
export function CustomerWelcome() {
  const { user } = useAuth();
  return (
    <section
      className="mx-auto max-w-2xl space-y-6 py-16 text-center"
      aria-labelledby="welcome-title"
    >
      <ScanLine
        aria-hidden="true"
        className="scan-pulse mx-auto text-primary"
      />
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">
        Exact Match Engine
      </p>
      <h1 id="welcome-title" className="text-4xl font-bold">
        Does It Exactly Match Reality?
      </h1>
      <p className="text-muted-foreground">
        Compare what was claimed with what the evidence shows, field by field.
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        {user ? (
          <Button asChild>
            <Link to="/account">Your account</Link>
          </Button>
        ) : (
          <>
            <Button asChild>
              <Link to="/signup">Create an account</Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/login">Sign in</Link>
            </Button>
          </>
        )}
      </div>
      <Link
        to="/admin/login"
        className="text-sm text-muted-foreground underline"
      >
        Reviewer access
      </Link>
    </section>
  );
}

export function CustomerEntry({ signup }: { signup: boolean }) {
  const auth = useAuth();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !supabase) return;
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    setBusy(true);
    setMessage("");
    setError("");
    try {
      if (signup) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: new URL("/account", window.location.origin).href,
          },
        });
        if (error) throw error;
        setMessage("Check your email to confirm your account if required.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch {
      setError(
        signup
          ? "Could not create the account. Try again or sign in if you already have one."
          : "Could not sign in. Check your email and password, then try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="panel mx-auto max-w-lg space-y-5 p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">
        Exact Match Engine
      </p>
      <h1 className="text-2xl font-bold">
        {signup ? "Create your account" : "Sign in"}
      </h1>
      <p className="text-sm text-muted-foreground">
        A customer account does not grant reviewer access.
      </p>
      {auth.user ? (
        <Button asChild>
          <Link to="/account">Open your account</Link>
        </Button>
      ) : (
        <>
          {!auth.configured && (
            <p role="status">
              Account access is unavailable on this deployment.
            </p>
          )}
          <form onSubmit={(event) => void submit(event)} className="space-y-4">
            <label className="block text-sm">
              Email
              <input
                name="email"
                type="email"
                required
                maxLength={254}
                autoComplete="username"
                className={input}
              />
            </label>
            <label className="block text-sm">
              Password
              <input
                name="password"
                type="password"
                required
                minLength={signup ? 12 : undefined}
                autoComplete={signup ? "new-password" : "current-password"}
                className={input}
              />
            </label>
            {message && <p role="status">{message}</p>}
            {error && <p role="alert">{error}</p>}
            <Button
              type="submit"
              disabled={busy || !auth.ready || !auth.configured}
            >
              {signup ? "Create account" : "Sign in"}
            </Button>
          </form>
          <Link
            to={signup ? "/login" : "/signup"}
            className="text-sm text-primary underline"
          >
            {signup
              ? "Already have an account? Sign in"
              : "New here? Create an account"}
          </Link>
        </>
      )}
    </section>
  );
}
