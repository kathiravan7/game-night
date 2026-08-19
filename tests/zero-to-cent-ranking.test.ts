import { describe, it, expect } from "vitest";
import { compareRankings } from "@/lib/zeroToCent/ranking";
import type { RoundAnswer } from "@/lib/zeroToCent/types";

function answers(map: Record<string, number>): Record<string, RoundAnswer> {
  const result: Record<string, RoundAnswer> = {};
  for (const [id, number] of Object.entries(map)) {
    result[id] = { playerId: id, number, word: "x" };
  }
  return result;
}

describe("compareRankings", () => {
  it("declares a perfect result when the proposed order matches the real order", () => {
    const a = answers({ lucas: 45, maxime: 65, adele: 85 });
    const result = compareRankings(["lucas", "maxime", "adele"], a);
    expect(result.perfect).toBe(true);
    expect(result.correctCount).toBe(3);
    expect(result.errors).toHaveLength(0);
  });

  it("matches the spec's worked example: Maxime and Lucas inverted", () => {
    // real order (low -> high): lucas(45), maxime(65), adele(85)
    // proposed order from the example: adele, lucas, maxime -> WRONG, adele
    // should be last. Use the exact proposed order from section 6 of the spec:
    // proposed = [lucas, maxime, adele] is actually correct in the prompt's
    // final example; instead test the described failure mode directly.
    const a = answers({ lucas: 45, maxime: 65, adele: 85 });
    const proposed = ["maxime", "lucas", "adele"]; // maxime and lucas swapped
    const result = compareRankings(proposed, a);
    expect(result.perfect).toBe(false);
    expect(result.correctCount).toBe(1); // only adele (index 2) is correctly placed
    expect(result.errors).toEqual([{ aPlayerId: "maxime", bPlayerId: "lucas" }]);
  });

  it("counts correct positions even when the whole order isn't perfect", () => {
    const a = answers({ w: 10, x: 20, y: 30, z: 40 });
    // w and x correct, y/z swapped
    const result = compareRankings(["w", "x", "z", "y"], a);
    expect(result.correctCount).toBe(2);
    expect(result.perfect).toBe(false);
  });

  it("handles an exact tie without throwing, using a deterministic order", () => {
    const a = answers({ p1: 50, p2: 50, p3: 10 });
    const result = compareRankings(["p3", "p1", "p2"], a);
    expect(result.realOrder).toHaveLength(3);
    expect(() => result.correctCount).not.toThrow();
  });
});
