import { describe, it, expect } from "vitest";
import { validateThemeContent } from "@/server/ai/validate";

describe("validateThemeContent", () => {
  it("accepts a normal, related-but-distinct pair", () => {
    const result = validateThemeContent({
      category: "Nature",
      civilWord: "Forêt",
      undercoverWord: "Jungle",
      difficulty: "medium",
    });
    expect(result.valid).toBe(true);
  });

  it("rejects identical words (case-insensitive)", () => {
    const result = validateThemeContent({
      category: "Nature",
      civilWord: "Forêt",
      undercoverWord: "forêt",
      difficulty: "medium",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects when one word contains the other", () => {
    const result = validateThemeContent({
      category: "Animaux",
      civilWord: "Chat",
      undercoverWord: "Chaton",
      difficulty: "easy",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects words that are too short", () => {
    const result = validateThemeContent({
      category: "Objets",
      civilWord: "A",
      undercoverWord: "Bateau",
      difficulty: "easy",
    });
    expect(result.valid).toBe(false);
  });

  it("rejects obviously unsafe content via the denylist", () => {
    const result = validateThemeContent({
      category: "Objets",
      civilWord: "Arme à feu",
      undercoverWord: "Couteau",
      difficulty: "hard",
    });
    expect(result.valid).toBe(false);
  });
});
