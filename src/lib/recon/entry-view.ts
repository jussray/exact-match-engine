export function entryView(path: string, ready: boolean, canReview: boolean) {
  const normalized = path.replace(/\/+$/, "") || "/";
  if (normalized === "/admin/login") return "login";
  if (ready && canReview) return "workspace";
  if (normalized === "/") return "public-home";
  return ready ? "restricted" : "loading";
}
