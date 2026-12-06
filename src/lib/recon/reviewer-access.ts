type VerifiedUser = { app_metadata?: Record<string, unknown> } | null;
type VerifyUser = (token: string) => Promise<VerifiedUser>;

// Keep authorization independent of the page guard and the user-editable profile.
export async function reviewerAccess(
  header: string | null,
  verify: VerifyUser,
): Promise<401 | 403 | 200> {
  const token = header?.match(
    /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$/i,
  )?.[1];
  if (!token || token.length > 8192) return 401;
  let user: VerifiedUser;
  try {
    user = await verify(token);
  } catch {
    return 401;
  }
  if (!user) return 401;
  const role = user.app_metadata?.["role"];
  return role === "admin" || role === "reviewer" ? 200 : 403;
}
