import { describe, it, expect } from "vitest";
import {
  compareFields,
  connectorStatus,
  normalizeValue,
  observation,
} from "./witness";
import type { Claim, Evidence } from "./types";
const now = "2026-10-01T00:00:00.000Z";
const claim = {
  id: "c",
  expected_version: '{"deployment_sha":"abc","route":"/"}',
  evidence_domain: "project",
  scope: "repository",
} as Claim;
const ev = (patch: Partial<Evidence> = {}) =>
  ({
    id: "e",
    claim_id: "c",
    domain: "project",
    observed_version: '{"deployment_sha":"abc","route":"/"}',
    observed_at: now,
    as_of: now,
    reference: "https://api.github.com/repos/a/b/commits/main",
    kind: "GitHub branch head",
    provider: "github",
    verification_class: "authoritative",
    scope: "repository",
    ...patch,
  }) as Evidence;
describe("witness comparison", () => {
  it("normalizes and exact matches", () => {
    expect(normalizeValue(" abc ")).toBe("abc");
    expect(compareFields(claim, [ev()], now).map((x) => x.status)).toEqual([
      "MATCH",
      "MATCH",
    ]);
  });
  it("isolates mismatch", () => {
    expect(
      compareFields(
        claim,
        [ev({ observed_version: '{"deployment_sha":"def","route":"/"}' })],
        now,
      ).map((x) => x.status),
    ).toEqual(["MISMATCH", "MATCH"]);
  });
  it("distinguishes missing stale blocked", () => {
    expect(compareFields(claim, [], now)[0]?.status).toBe("MISSING");
    expect(
      compareFields(claim, [ev({ as_of: "2026-09-01T00:00:00Z" })], now)[0]
        ?.status,
    ).toBe("STALE");
    expect(
      compareFields(claim, [ev({ verification_class: "manual" })], now)[0]
        ?.status,
    ).toBe("BLOCKED");
  });
  it("retains provenance", () => {
    expect(observation(ev())[0]).toMatchObject({
      provider: "github",
      raw: '{"deployment_sha":"abc","route":"/"}',
      normalized: "abc",
      confidence: "direct",
    });
  });
  it("truthfully reports connector setup", () => {
    expect(connectorStatus("custom")).toBe("Not configured");
    expect(connectorStatus("setup")).toBe("Needs setup");
    expect(connectorStatus("public-read")).toBe("Available");
  });
});
