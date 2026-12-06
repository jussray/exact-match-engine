import { describe, expect, it, vi } from "vitest";
import { reviewerAccess } from "./reviewer-access";
import { entryView } from "./entry-view";

describe("customer and reviewer access", () => {
  it("opens branded public account routes, not private data or reviewer tools", () => {
    expect(entryView("/signup", true, false)).toBe("login");
    expect(entryView("/login/", true, false)).toBe("login");
    expect(entryView("/account", true, false)).toBe("customer-restricted");
    expect(entryView("/account", false, false)).toBe("loading");
    expect(entryView("/account", true, false, true)).toBe("account");
    expect(entryView("/claims/new", true, false, true)).toBe("restricted");
    expect(entryView("/claims/new", true, true, true)).toBe("workspace");
  });
  it("refuses missing and malformed credentials without contacting a provider", async () => {
    const verify = vi.fn(async () => null);
    expect(await reviewerAccess(null, verify)).toBe(401);
    expect(await reviewerAccess("Bearer invalid", verify)).toBe(401);
    expect(verify).not.toHaveBeenCalled();
  });
  it("refuses an unauthenticated caller, an outage, and an ordinary customer's requested role", async () => {
    expect(await reviewerAccess("Bearer a.b.c", async () => null)).toBe(401);
    expect(
      await reviewerAccess("Bearer a.b.c", async () => {
        throw new Error("offline");
      }),
    ).toBe(401);
    const customer = { app_metadata: {}, user_metadata: { role: "admin" } };
    expect(await reviewerAccess("Bearer a.b.c", async () => customer)).toBe(
      403,
    );
  });
  it("lets provider-verified, separately assigned reviewers through", async () => {
    for (const role of ["reviewer", "admin"]) {
      const verify = vi.fn(async () => ({ app_metadata: { role } }));
      expect(await reviewerAccess("Bearer a.b.c", verify)).toBe(200);
      expect(verify).toHaveBeenCalledWith("a.b.c");
    }
  });
});
