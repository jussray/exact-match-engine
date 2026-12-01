import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { reviewerConfigured, reviewerSession, type ReviewerRole, type ReviewerUser } from "./reviewer-client";
export type { ReviewerRole } from "./reviewer-client";

type AuthContextValue = { ready: boolean; configured: boolean; user: ReviewerUser | null; role: ReviewerRole | null; canReview: boolean; signIn: () => Promise<void>; signOut: () => Promise<void> };
const AuthContext = createContext<AuthContextValue | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<{ user: ReviewerUser; role: ReviewerRole } | null>(null);
  const [ready, setReady] = useState(false);
  const [configured, setConfigured] = useState(false);
  useEffect(() => {
    let active = true;
    let generation = 0;
    const refresh = async () => {
      const current = ++generation;
      try {
        const available = await reviewerConfigured();
        if (!active || current !== generation) return;
        setConfigured(available);
        const value = available ? await reviewerSession().catch(() => null) : null;
        if (active && current === generation) setSession(value);
      } catch {
        if (active && current === generation) { setConfigured(false); setSession(null); }
      } finally {
        if (active && current === generation) setReady(true);
      }
    };
    void refresh();
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(onVisible, 60_000);
    return () => { active = false; generation++; window.clearInterval(timer); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", onVisible); };
  }, []);
  const signIn = useCallback(async () => {
    if (!configured) throw new Error("Reviewer access is unavailable.");
    window.location.assign("/api/reviewer/enter");
  }, [configured]);
  const signOut = useCallback(async () => {
    setSession(null);
    window.location.replace("/cdn-cgi/access/logout");
  }, []);
  const value = useMemo<AuthContextValue>(() => ({ ready, configured, user: session?.user ?? null, role: session?.role ?? null, canReview: session !== null, signIn, signOut }), [ready, configured, session, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}
