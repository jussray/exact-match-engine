export function entryView(
  path: string,
  ready: boolean,
  canReview: boolean,
  signedIn = false,
) {
  const normalized = path.replace(/\/+$/, "") || "/";
  if (["/admin/login", "/login", "/signup"].includes(normalized))
    return "login";
  if (normalized === "/account")
    return !ready ? "loading" : signedIn ? "account" : "customer-restricted";
  if (ready && canReview) return "workspace";
  if (normalized === "/") return "public-home";
  return ready ? "restricted" : "loading";
}
