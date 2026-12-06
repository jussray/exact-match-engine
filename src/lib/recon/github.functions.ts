import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireReviewer } from "./reviewer-access.server";
import { readPublicGitHubHead } from "./public-github-head";

const input = z.object({
  owner: z.string().regex(/^[\w.-]{1,39}$/),
  repo: z.string().regex(/^[\w.-]{1,100}$/),
  branch: z
    .string()
    .min(1)
    .max(150)
    .regex(/^[\w./-]+$/),
});

export const readGitHubHead = createServerFn({ method: "GET" })
  .validator((data) => input.parse(data))
  .handler(async ({ data }) => {
    await requireReviewer();
    return readPublicGitHubHead(data);
  });
