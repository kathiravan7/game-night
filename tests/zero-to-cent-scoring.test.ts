import { describe, it, expect } from "vitest";
import { computeRoundPoints, RANKING_SCORE_TIERS, DEFAULT_POINTS } from "@/lib/zeroToCent/scoring";

describe("computeRoundPoints", () => {
  it("awards the top tier for a perfect ranking (0 mismatches)", () => {
    expect(computeRoundPoints(0)).toBe(3);
  });

  it("follows the configured tiers exactly", () => {
    for (const tier of RANKING_SCORE_TIERS) {
      expect(computeRoundPoints(tier.maxErrors)).toBe(tier.points);
    }
  });

  it("falls back to DEFAULT_POINTS beyond the last tier", () => {
    expect(computeRoundPoints(3)).toBe(DEFAULT_POINTS);
    expect(computeRoundPoints(10)).toBe(DEFAULT_POINTS);
  });
});
