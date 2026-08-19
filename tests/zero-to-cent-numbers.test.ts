import { describe, it, expect } from "vitest";
import { generateSecretNumbers } from "@/lib/zeroToCent/numbers";

describe("generateSecretNumbers", () => {
  it("returns the requested count of numbers", () => {
    expect(generateSecretNumbers(5)).toHaveLength(5);
  });

  it("never produces duplicates", () => {
    for (let trial = 0; trial < 20; trial++) {
      const numbers = generateSecretNumbers(12);
      expect(new Set(numbers).size).toBe(12);
    }
  });

  it("keeps every number within [0, 100]", () => {
    const numbers = generateSecretNumbers(20);
    for (const n of numbers) {
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(100);
    }
  });

  it("can produce the maximum of 101 distinct values", () => {
    const numbers = generateSecretNumbers(101);
    expect(new Set(numbers).size).toBe(101);
  });

  it("throws if asked for more than 101 distinct values", () => {
    expect(() => generateSecretNumbers(102)).toThrow();
  });
});
