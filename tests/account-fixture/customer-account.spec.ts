import { expect, test, type Page } from "@playwright/test";

const fixtureOrigin = "https://exact-match-fixture.invalid";
const alice = "alice@example.invalid";
const bob = "bob@example.invalid";
const flag = "exact_match_newsletter_v1";

async function mockAuth(page: Page) {
  const preferences = new Map<string, boolean>();
  let rejectLookup = false;
  const users = new Map([
    [alice, "fixture-alice"],
    [bob, "fixture-bob"],
  ]);
  const profile = (email: string) => ({
    id: users.get(email),
    aud: "authenticated",
    role: "authenticated",
    email,
    email_confirmed_at: "2026-01-01T00:00:00Z",
    created_at: "2026-01-01T00:00:00Z",
    app_metadata: {},
    user_metadata: { [flag]: preferences.get(email) === true },
  });
  await page.route(fixtureOrigin + "/**", async (route) => {
    const request = route.request();
    const headers = {
      "access-control-allow-origin": "http://127.0.0.1:4174",
      "access-control-allow-methods": "GET, POST, PUT, OPTIONS",
      "access-control-allow-headers":
        "authorization, apikey, content-type, x-client-info, x-supabase-api-version",
    };
    const reply = (json: unknown, status = 200) =>
      route.fulfill({ status, headers, json });
    if (request.method() === "OPTIONS")
      return route.fulfill({ status: 204, headers });
    const url = new URL(request.url());
    if (
      url.pathname === "/auth/v1/token" &&
      url.searchParams.get("grant_type") === "password"
    ) {
      const email = request.postDataJSON().email;
      if (!users.has(email))
        return reply({ message: "Invalid fixture user" }, 401);
      return reply({
        access_token: users.get(email),
        refresh_token: "refresh-" + users.get(email),
        token_type: "bearer",
        expires_in: 3600,
        user: profile(email),
      });
    }
    const token = request.headers()["authorization"]?.replace(/^Bearer /i, "");
    const email = [...users].find(([, value]) => value === token)?.[0];
    if (!email || rejectLookup)
      return reply({ message: "No verified fixture user" }, 401);
    if (url.pathname === "/auth/v1/user" && request.method() === "GET")
      return reply(profile(email));
    if (url.pathname === "/auth/v1/user" && request.method() === "PUT") {
      preferences.set(email, request.postDataJSON().data?.[flag] === true);
      return reply(profile(email));
    }
    if (url.pathname === "/auth/v1/logout")
      return route.fulfill({ status: 204, headers });
    return reply({ message: "Unrecognized fixture route" }, 404);
  });
  return {
    rejectNextLookups: () => {
      rejectLookup = true;
    },
  };
}

async function signIn(page: Page, email: string) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("test-fixture-password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.getByRole("link", { name: "Open your account" }).click();
  await expect(page.getByText(email, { exact: true })).toBeVisible();
}

test("two customer sessions keep optional preferences separate and cannot mount reviewer routes", async ({
  page,
}) => {
  await mockAuth(page);
  await signIn(page, alice);
  await expect(
    page.getByText("Newsletter: Not opted in", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Opt in", exact: true }).click();
  await expect(
    page.getByText("Newsletter: Opted in", { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Newsletter: Opted in", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Sign in to open your account" }),
  ).toBeVisible();
  await expect(page.getByText(alice, { exact: true })).toHaveCount(0);
  await signIn(page, bob);
  await expect(page.getByText(alice, { exact: true })).toHaveCount(0);
  await expect(
    page.getByText("Newsletter: Not opted in", { exact: true }),
  ).toBeVisible();
  await page.goto("/receipts");
  await expect(
    page.getByRole("heading", { name: "Reviewer authorization required" }),
  ).toBeVisible();
  await expect(
    page.getByRole("navigation", { name: "Module pages" }),
  ).toHaveCount(0);
});

test("a stored session cannot reopen the account when verification fails", async ({
  page,
}) => {
  const auth = await mockAuth(page);
  await signIn(page, alice);
  auth.rejectNextLookups();
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Sign in to open your account" }),
  ).toBeVisible();
  await expect(page.getByText(alice, { exact: true })).toHaveCount(0);
});
