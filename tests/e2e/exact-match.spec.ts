import { expect, test, type Page } from "@playwright/test";

const reviewerEmail = process.env.E2E_REVIEWER_EMAIL;
const reviewerPassword = process.env.E2E_REVIEWER_PASSWORD;
const persistenceConfigured = Boolean(
  process.env.VITE_SUPABASE_URL &&
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY &&
  reviewerEmail &&
  reviewerPassword,
);

async function signInReviewer(page: Page) {
  test.skip(
    !persistenceConfigured,
    "Requires a configured reviewer account for protected dashboard coverage.",
  );
  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(reviewerEmail!);
  await page.getByLabel("Password").fill(reviewerPassword!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/?$/);
}

test("signup and login are public but direct account and proof routes stay restricted", async ({
  page,
}) => {
  await page.goto("/signup");
  await expect(
    page.getByRole("heading", { name: "Create your account" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  await page.getByRole("link", { name: /Already have an account/ }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await page.goto("/account");
  await expect(
    page.getByRole("heading", { name: "Sign in to open your account" }),
  ).toBeVisible();
  await expect(page.getByText("Newsletter:", { exact: false })).toHaveCount(0);
  await page.goto("/receipts");
  await expect(
    page.getByRole("heading", { name: "Reviewer authorization required" }),
  ).toBeVisible();
});

test("home is a truthful customer-facing verification lab", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Does It Exactly Match Reality/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("status", { name: /Comparison status:/ }),
  ).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText(
    /ULTRATHINK|Founder Control Room|FOUNDER VERIFIED|98\.7%|PROOF VALIDATED/i,
  );
  await expect(
    page.getByRole("link", { name: /Create an account/i }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Export CSV" })).toHaveCount(0);
});

test("reduced motion disables scanner animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const animationName = await page
    .locator(".scan-pulse")
    .evaluate((el) => getComputedStyle(el).animationName);
  expect(animationName).toBe("none");
});

test("signed-out visitors cannot mutate proof state or fall back to browser-local storage", async ({
  page,
}) => {
  await page.goto("/claims/new");
  await expect(
    page.getByRole("heading", { name: /Reviewer authorization required/i }),
  ).toBeVisible();
  await expect(page.getByText("Reviewer login", { exact: true })).toBeVisible();
  const legacyState = await page.evaluate(() =>
    localStorage.getItem("recon-state-v2"),
  );
  expect(legacyState).toBeNull();
});

test("reviewer runs a real GitHub claim to receipt and database state survives a fresh session", async ({
  page,
  browser,
}) => {
  test.skip(
    !persistenceConfigured,
    "Requires Exact Match Supabase secrets and an authorized reviewer test account.",
  );

  await page.goto("/admin/login");
  await page.getByLabel("Email").fill(reviewerEmail!);
  await page.getByLabel("Password").fill(reviewerPassword!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin\/?$/);

  const intake = page.getByTestId("repository-intake");
  await intake.getByRole("button", { name: "Observe head" }).click();
  await expect(intake.getByText(/Observed GitHub head/i)).toBeVisible({
    timeout: 30_000,
  });
  await intake.getByRole("button", { name: "Run claim and reconcile" }).click();
  await expect(page.getByTestId("intake-findings")).toBeVisible();
  await expect
    .poll(async () => page.getByTestId("persistence-status").textContent())
    .toBe("saved");

  const claimLink = page.getByRole("link", {
    name: /Open claim evidence \+ findings/i,
  });
  const claimHref = await claimLink.getAttribute("href");
  expect(claimHref).toMatch(/^\/claims\/claim-/);

  await page.reload();
  await expect(
    page.getByRole("heading", { name: /Reviewer dashboard/i }),
  ).toBeVisible();
  await expect(page.locator(`a[href="${claimHref}"]`).first()).toBeVisible();

  const freshContext = await browser.newContext();
  const freshPage = await freshContext.newPage();
  await freshPage.goto("/admin/login");
  await freshPage.getByLabel("Email").fill(reviewerEmail!);
  await freshPage.getByLabel("Password").fill(reviewerPassword!);
  await freshPage.getByRole("button", { name: "Sign in" }).click();
  await expect(freshPage).toHaveURL(/\/admin\/?$/);
  await expect(
    freshPage.locator(`a[href="${claimHref}"]`).first(),
  ).toBeVisible();

  const freshIntake = freshPage.getByTestId("repository-intake");
  await freshIntake.getByRole("button", { name: "Observe head" }).click();
  await expect(freshIntake.getByText(/Observed GitHub head/i)).toBeVisible({
    timeout: 30_000,
  });
  await freshIntake
    .getByRole("button", { name: "Run claim and reconcile" })
    .click();
  await expect(freshPage.getByTestId("intake-findings")).toBeVisible();
  await expect
    .poll(async () => freshPage.getByTestId("persistence-status").textContent())
    .toBe("saved");
  await freshContext.close();
});

test("native witness date inputs restore shared URLs for reviewers", async ({
  page,
}) => {
  await signInReviewer(page);
  await page.goto("/?from=2031-01-01&to=2031-01-10");
  await expect(
    page.getByRole("heading", { name: "Current Results" }),
  ).toBeVisible();
  await expect(page.locator("body")).not.toContainText(
    /Local workspace \/ browser-only|No claims or results exist in this browser yet/i,
  );
  const from = page.getByTestId("prov-from");
  const to = page.getByTestId("prov-to");
  const exportButton = page.getByRole("button", { name: "Export CSV" });

  await expect(from).toHaveValue("2031-01-01");
  await expect(to).toHaveValue("2031-01-10");
  await expect(page.getByTestId("prov-empty")).toBeVisible();
  await expect(exportButton).toBeDisabled();

  await from.fill("2031-01-02");
  await expect(page).toHaveURL(/from=2031-01-02/);
  await page.reload();
  await expect(from).toHaveValue("2031-01-02");
  await expect(to).toHaveValue("2031-01-10");

  await page.getByRole("button", { name: "Reset" }).click();
  await expect(from).toHaveValue("");
  await expect(to).toHaveValue("");
  await expect(exportButton).toBeDisabled();
});

test("witness range presets remain operable without optional calendar and popover dependencies", async ({
  page,
}) => {
  await signInReviewer(page);
  await page.goto("/");
  for (const days of [7, 30, 90]) {
    await page.getByRole("button", { name: `Last ${days} days` }).click();
    await expect(page.getByTestId("prov-from")).not.toHaveValue("");
    await expect(page.getByTestId("prov-to")).not.toHaveValue("");
    await expect(
      page.getByRole("button", { name: `Last ${days} days` }),
    ).toHaveAttribute("aria-pressed", "true");
  }
});

test("public reviewer login does not expose provisioning instructions", async ({
  page,
}) => {
  await page.goto("/admin/login");
  await expect(
    page.getByRole("heading", { name: "Admin login" }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "This workspace is available only to authorized reviewers. There is no public sign-up.",
    ),
  ).toBeVisible();
  await expect(page.locator("body")).not.toContainText(
    /infra\/supabase|VITE_SUPABASE_|app metadata|Provision an Exact Match-owned/i,
  );
});

test("public welcome hides results and does not claim browser-local evidence storage", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: /Does It Exactly Match Reality/i }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Current Results" }),
  ).toHaveCount(0);
  await expect(page.locator("body")).not.toContainText(
    /Local workspace \/ browser-only|No claims or results exist in this browser yet/i,
  );
});

test("public entry shows sign-in without mounting restricted modules", async ({
  page,
}) => {
  await page.goto("/");
  for (const landmark of ["banner", "main"] as const) {
    const signIn = page
      .getByRole(landmark)
      .getByRole("link", { name: "Sign in", exact: true });
    await expect(signIn).toBeVisible();
    await expect(signIn).toHaveAttribute("href", "/login");
  }
  await expect(
    page.getByRole("navigation", { name: "Module pages" }),
  ).toHaveCount(0);
  for (const route of [
    "/claims",
    "/evidence",
    "/receipts",
    "/connectors",
    "/rules",
    "/attacks",
    "/continuity",
    "/admin",
  ]) {
    await page.goto(route);
    await expect(
      page.getByRole("heading", { name: "Reviewer authorization required" }),
    ).toBeVisible();
    await expect(page.getByTestId("repository-intake")).toHaveCount(0);
    await expect(page.getByTestId("connector-list")).toHaveCount(0);
  }
  await page.getByRole("link", { name: "Reviewer login" }).click();
  await expect(
    page.getByRole("heading", { name: "Admin login" }),
  ).toBeVisible();
});
