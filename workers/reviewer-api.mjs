// Cloudflare-native reviewer API. Not mounted until deployment integration is reviewed.
const PREFIX = "/api/reviewer/";
const WORKSPACE = "exact-match";
const MAX_BYTES = 500_000;
const decoder = new TextDecoder("utf-8", { fatal: true });
const encoder = new TextEncoder();

function decode(value) {
  if (!/^[A-Za-z0-9_-]+$/.test(value) || value.length % 4 === 1) throw new Error("Invalid encoding");
  return Uint8Array.from(atob(value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=")), c => c.charCodeAt(0));
}

export function validClaims(claims, issuer, audience, now) {
  return claims?.iss === issuer &&
    (Array.isArray(claims.aud) ? claims.aud.includes(audience) : claims.aud === audience) &&
    Number.isFinite(claims.exp) && claims.exp > now &&
    Number.isFinite(claims.iat) && claims.iat <= now + 30 &&
    (claims.nbf === undefined || (Number.isFinite(claims.nbf) && claims.nbf <= now)) &&
    claims.type === "app" &&
    typeof claims.sub === "string" && claims.sub.length > 0 && claims.sub.length <= 256 &&
    typeof claims.email === "string" && claims.email.length > 0 && claims.email.length <= 320;
}

export function configured(env) {
  return Boolean(env?.EXACT_MATCH_DB &&
    /^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(env?.ACCESS_ISSUER || "") &&
    typeof env?.ACCESS_AUD === "string" && env.ACCESS_AUD.length > 0 &&
    /^https:\/\/exactmatch\.jussco\.company$/.test(env?.PUBLIC_ORIGIN || ""));
}

export async function verifyAccessToken(token, issuer, audience, { fetcher = fetch, now = Math.floor(Date.now() / 1000) } = {}) {
  if (!token || token.length > 16384 || !/^https:\/\/[a-z0-9-]+\.cloudflareaccess\.com$/.test(issuer)) return null;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return null;
    const header = JSON.parse(decoder.decode(decode(parts[0])));
    const claims = JSON.parse(decoder.decode(decode(parts[1])));
    if (header.alg !== "RS256" || typeof header.kid !== "string" || !validClaims(claims, issuer, audience, now)) return null;
    const response = await fetcher(issuer + "/cdn-cgi/access/certs", { redirect: "error" });
    if (!response.ok) return null;
    const jwks = await response.json();
    const key = jwks.keys?.find(k => k.kid === header.kid && k.kty === "RSA" && (!k.alg || k.alg === "RS256") && (!k.use || k.use === "sig"));
    if (!key) return null;
    const publicKey = await crypto.subtle.importKey("jwk", key, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", publicKey, decode(parts[2]), encoder.encode(parts[0] + "." + parts[1]));
    return valid ? { subject: claims.sub, email: claims.email.toLowerCase() } : null;
  } catch { return null; }
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: {
    "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  }});
}

async function readBoundedJSON(request) {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get("content-type") || "")) throw new Error("Invalid content type");
  if (!request.body || Number(request.headers.get("content-length") || 0) > MAX_BYTES) throw new Error("Invalid body");
  const reader = request.body.getReader();
  let total = 0;
  const parts = [];
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BYTES) { await reader.cancel(); throw new Error("Body too large"); }
      parts.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) { bytes.set(part, offset); offset += part.byteLength; }
  return JSON.parse(decoder.decode(bytes));
}

export function validSnapshot(body) {
  if (!body || typeof body !== "object" || !Number.isSafeInteger(body.revision) || body.revision < 0 || body.revision >= Number.MAX_SAFE_INTEGER) return false;
  const s = body.state;
  if (!s || typeof s !== "object" || Array.isArray(s)) return false;
  return ["claims","evidence","receipts","runs","continuity","cookies","attacks","rules"].every(key => Array.isArray(s[key]));
}

export async function handleReviewerApi(request, env, verify = verifyAccessToken) {
  const url = new URL(request.url);
  if (url.pathname === "/api/reviewer-status") return request.method === "GET" ? json({ configured: configured(env) }) : json({ error: "method_not_allowed" }, 405);
  if (!url.pathname.startsWith(PREFIX)) return null;
  if (url.pathname !== PREFIX + "session" && url.pathname !== PREFIX + "workspace" && url.pathname !== PREFIX + "enter") return json({ error: "not_found" }, 404);
  if (!configured(env)) return json({ error: "reviewer_service_unconfigured" }, 503);
  if (url.origin !== env.PUBLIC_ORIGIN) return json({ error: "forbidden_origin" }, 403);
  try {
    const identity = await verify(request.headers.get("cf-access-jwt-assertion"), env.ACCESS_ISSUER, env.ACCESS_AUD);
    if (!identity) return json({ error: "authentication_required" }, 401);
    const db = env.EXACT_MATCH_DB;
    const member = await db.prepare("SELECT role FROM reviewer_members WHERE subject = ? AND email = ? AND enabled = 1").bind(identity.subject, identity.email).first();
    if (!member || !["admin","reviewer"].includes(member.role)) return json({ error: "reviewer_required" }, 403);
    if (url.pathname === PREFIX + "enter") {
      if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
      return new Response(null, { status: 303, headers: { Location: "/admin", "Cache-Control": "no-store" } });
    }
    if (url.pathname === PREFIX + "session") {
      if (request.method !== "GET") return json({ error: "method_not_allowed" }, 405);
      return json({ user: { id: identity.subject, email: identity.email }, role: member.role });
    }
    if (request.method === "GET") {
      const row = await db.prepare("SELECT state, revision, updated_at FROM recon_workspace_state WHERE workspace_key = ?").bind(WORKSPACE).first();
      if (!row) return json({ error: "workspace_uninitialized" }, 503);
      return json({ state: JSON.parse(row.state), revision: row.revision, updated_at: row.updated_at });
    }
    if (request.method !== "PUT") return json({ error: "method_not_allowed" }, 405);
    if (request.headers.get("origin") !== env.PUBLIC_ORIGIN) return json({ error: "forbidden_origin" }, 403);
    let body;
    try { body = await readBoundedJSON(request); } catch { return json({ error: "invalid_body" }, 400); }
    if (!validSnapshot(body)) return json({ error: "invalid_snapshot" }, 400);
    const state = JSON.stringify(body.state);
    const updatedAt = new Date().toISOString();
    const result = await db.prepare("UPDATE recon_workspace_state SET state = ?, revision = revision + 1, updated_at = ?, updated_by = ? WHERE workspace_key = ? AND revision = ? AND EXISTS (SELECT 1 FROM reviewer_members WHERE subject = ? AND email = ? AND enabled = 1 AND role IN ('admin','reviewer')) RETURNING revision, updated_at")
      .bind(state, updatedAt, identity.subject, WORKSPACE, body.revision, identity.subject, identity.email).first();
    if (!result) return json({ error: "revision_or_authorization_conflict" }, 409);
    return json(result);
  } catch { return json({ error: "reviewer_service_unavailable" }, 503); }
}
