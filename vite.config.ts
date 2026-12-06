import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { loadEnv } from "vite";

const isVercel = Boolean(process.env["VERCEL"]);
const isCustomerEntryPreview =
  !isVercel &&
  process.env["WORKERS_CI"] === "1" &&
  process.env["WORKERS_CI_BRANCH"] === "review/customer-entry-20261204";

if (isCustomerEntryPreview) {
  const env = loadEnv("production", process.cwd(), "VITE_");
  if (env["VITE_SUPABASE_URL"] || env["VITE_SUPABASE_PUBLISHABLE_KEY"]) {
    throw new Error(
      "The customer-entry Worker preview must not bundle a Supabase auth project.",
    );
  }
}

// Workers Builds uses `wrangler preview` only for this review branch. Nitro
// redirects Wrangler to its generated config, which must include previews.
const customerEntryPreview = {
  cloudflare: {
    deployConfig: true,
    wrangler: { name: "exact-match-engine", previews: {} },
  },
};

export default defineConfig({
  ...(isVercel
    ? { nitro: { preset: "vercel" } }
    : isCustomerEntryPreview
      ? { nitro: customerEntryPreview }
      : {}),
});
