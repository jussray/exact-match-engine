type Target = { owner: string; repo: string; branch: string };

// Public-only witness. Do not attach a privileged repository credential.
export async function readPublicGitHubHead(
  data: Target,
  transport: typeof fetch = fetch,
) {
  if (
    !/^[\w.-]{1,39}$/.test(data.owner) ||
    !/^[\w.-]{1,100}$/.test(data.repo) ||
    !/^[\w./-]{1,150}$/.test(data.branch) ||
    [data.owner, data.repo, data.branch].some((v) => v === "." || v === "..")
  ) {
    throw new Error("Invalid public GitHub target");
  }
  const url = `https://api.github.com/repos/${encodeURIComponent(data.owner)}/${encodeURIComponent(data.repo)}/commits/${encodeURIComponent(data.branch)}`;
  const response = await transport(url, {
    headers: {
      Accept: "application/vnd.github+json",
      "User-Agent": "Exact-Match-Engine",
    },
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok)
    throw new Error(
      `GitHub public read failed (${response.status}). Check public repository access and branch.`,
    );
  const body: unknown = await response.json();
  if (
    !body ||
    typeof body !== "object" ||
    !("sha" in body) ||
    typeof body.sha !== "string" ||
    !/^[a-f0-9]{40}$/.test(body.sha)
  ) {
    throw new Error("Invalid GitHub response");
  }
  return { sha: body.sha, source: url, retrieved_at: new Date().toISOString() };
}
