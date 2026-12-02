import { describe, expect, it, vi } from "vitest";
import { readPublicGitHubHead } from "./public-github-head";
import { entryView } from "./entry-view";

describe("public GitHub witness", () => {
  it("never sends privileged credentials and rejects redirects", async () => {
    vi.stubEnv("GITHUB_TOKEN", "fixture-secret");
    try {
      const transport = vi.fn(
        async (_url: RequestInfo | URL, init?: RequestInit) => {
          expect(new Headers(init?.headers).has("Authorization")).toBe(false);
          expect(init?.redirect).toBe("error");
          return new Response(JSON.stringify({ sha: "a".repeat(40) }));
        },
      );
      const result = await readPublicGitHubHead(
        { owner: "example", repo: "sample", branch: "main" },
        transport,
      );
      expect(result.sha).toBe("a".repeat(40));
      expect(transport).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllEnvs();
    }
  });
  it("fails without returning private data or retrying with credentials", async () => {
    const transport = vi.fn(
      async () => new Response("fixture private response", { status: 404 }),
    );
    await expect(
      readPublicGitHubHead(
        { owner: "example", repo: "sample", branch: "main" },
        transport,
      ),
    ).rejects.toThrow("GitHub public read failed (404)");
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it("rejects dot segments before transport", async () => {
    const transport = vi.fn(async () => new Response());
    await expect(
      readPublicGitHubHead(
        { owner: "..", repo: "sample", branch: "main" },
        transport,
      ),
    ).rejects.toThrow();
    expect(transport).not.toHaveBeenCalled();
  });
});
describe("workspace entry", () => {
  it("only exposes public home and login without a verified reviewer", () => {
    for (const path of [
      "/claims",
      "/claims/new",
      "/evidence",
      "/receipts",
      "/admin",
      "/connectors",
      "/rules",
      "/attacks",
      "/continuity",
    ]) {
      expect(entryView(path, true, false)).toBe("restricted");
      expect(entryView(path, false, false)).toBe("loading");
      expect(entryView(path, true, true)).toBe("workspace");
    }
    expect(entryView("/", false, false)).toBe("public-home");
    expect(entryView("/admin/login", false, false)).toBe("login");
  });
});
