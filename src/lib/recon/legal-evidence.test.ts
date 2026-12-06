import { describe, expect, it } from "vitest";
import { compareLegalEvidence } from "./engine";
const now = Date.parse("2026-12-03T19:00:00.000Z");
const receipt = {
  schema: "juss/legal-evidence-receipt@v1",
  project: "example",
  source: "truth-weaver",
  researchStatus: "VERIFIED_SOURCES",
  fingerprint: "a".repeat(64),
  freshness: "FRESH",
  observedAt: new Date(now).toISOString(),
  authorizing: false,
  complianceVerified: false,
};
describe("TruthWeaver exact receipt comparison", () => {
  it("matches fingerprint only, without certifying project compliance", () => {
    expect(
      compareLegalEvidence(receipt, "example", "a".repeat(64), now),
    ).toMatchObject({
      state: "fingerprint_match",
      truthState: "INFERRED",
      provenanceVerified: false,
      complianceVerified: false,
      authorizing: false,
    });
  });
  it("rejects stale, wrong project, changed and incomplete evidence", () => {
    expect(
      compareLegalEvidence(receipt, "example", "b".repeat(64), now).state,
    ).toBe("fingerprint_mismatch");
    expect(
      compareLegalEvidence(receipt, "other", "a".repeat(64), now).state,
    ).toBe("invalid_receipt");
    expect(
      compareLegalEvidence(receipt, "example", "a".repeat(64), now + 86400001)
        .state,
    ).toBe("stale_receipt");
    expect(
      compareLegalEvidence(
        { ...receipt, researchStatus: "PARTIAL" },
        "example",
        "a".repeat(64),
        now,
      ).state,
    ).toBe("insufficient_research");
  });
});
