import { createClient } from "@supabase/supabase-js";
import { getRequest } from "@tanstack/react-start/server";
import { reviewerAccess } from "./reviewer-access";

export async function requireReviewer() {
  const status = await reviewerAccess(
    getRequest().headers.get("Authorization"),
    async (token) => {
      const url = import.meta.env["VITE_SUPABASE_URL"]?.trim();
      const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"]?.trim();
      if (!url || !key) return null;
      const client = createClient(url, key, {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
          detectSessionInUrl: false,
        },
      });
      const { data, error } = await client.auth.getUser(token);
      return error ? null : data.user;
    },
  );
  if (status !== 200) {
    throw new Response(
      status === 403 ? "Reviewer authorization required." : "Sign in required.",
      {
        status,
        headers: { "Cache-Control": "private, no-store" },
      },
    );
  }
}
