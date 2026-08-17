import { describe, it, expect } from "vitest";
import { pickFallbackTheme, FALLBACK_THEMES } from "@/server/ai/fallbackThemes";
import { validateThemeContent } from "@/server/ai/validate";

describe("FALLBACK_THEMES", () => {
  it("every entry in the static bank passes content validation", () => {
    for (const theme of FALLBACK_THEMES) {
      const result = validateThemeContent(theme);
      expect(result.valid, `${theme.civilWord}/${theme.undercoverWord}: ${result.reason}`).toBe(true);
    }
  });

  it("has no duplicate word pairs", () => {
    const seen = new Set<string>();
    for (const t of FALLBACK_THEMES) {
      const key = `${t.civilWord}|${t.undercoverWord}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });
});

describe("pickFallbackTheme", () => {
  it("returns a theme marked as fallback source", () => {
    const theme = pickFallbackTheme();
    expect(theme.source).toBe("fallback");
    expect(theme.civilWord).not.toBe(theme.undercoverWord);
  });

  it("honors a specific category when available", () => {
    const theme = pickFallbackTheme("Nature");
    expect(theme.category).toBe("Nature");
  });

  it("avoids pairs passed in the avoid list when alternatives exist", () => {
    const avoid = FALLBACK_THEMES.filter((t) => t.category === "Nature").map((t) => ({
      civilWord: t.civilWord,
      undercoverWord: t.undercoverWord,
    }));
    const theme = pickFallbackTheme("Nature", undefined, avoid);
    // All Nature pairs are excluded, so it should fall back to the full pool
    // rather than repeat one of the avoided pairs.
    const isAvoided = avoid.some(
      (a) => a.civilWord === theme.civilWord && a.undercoverWord === theme.undercoverWord
    );
    expect(isAvoided).toBe(false);
  });

  it("falls back to the full pool when no theme matches the requested category", () => {
    const theme = pickFallbackTheme("CatégorieInexistante");
    expect(theme).toBeDefined();
    expect(theme.civilWord.length).toBeGreaterThan(0);
  });
});
