import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/admin/login")({ component: AdminLogin });
function AdminLogin() {
  const auth = useAuth();
  const [error, setError] = useState("");
  if (!auth.ready) return <p className="text-sm text-muted-foreground">Checking reviewer access…</p>;
  if (auth.canReview) return <div className="panel mx-auto max-w-lg space-y-3 p-5"><h1 className="text-xl font-bold">Reviewer session active</h1><p>Signed in as {auth.user?.email ?? "authorized reviewer"}.</p><Link to="/admin">Open admin dashboard</Link></div>;
  return <div className="mx-auto max-w-lg space-y-4">
    <div><p className="text-[10px] font-semibold uppercase tracking-widest text-primary">Reviewer access</p><h1 className="mt-1 text-xl font-bold">Admin login</h1><p className="mt-2 text-sm text-muted-foreground">This workspace is available only to authorized reviewers. There is no public sign-up.</p></div>
    {!auth.configured && <div className="panel border-destructive/50 p-4 text-sm"><p className="font-semibold text-destructive">Reviewer sign-in unavailable</p><p>Reviewer access is not yet ready on this deployment. Please contact the workspace administrator.</p></div>}
    <div className="panel space-y-4 p-5"><p>Continue through the protected reviewer sign-in service.</p>{error && <p role="alert">{error}</p>}<Button type="button" disabled={!auth.configured} onClick={()=>{void auth.signIn().catch(err=>setError(err instanceof Error?err.message:"Sign-in unavailable"));}}>Sign in</Button></div>
  </div>;
}
