import { describe, it, expect } from "vitest";
import { THEMES, pickRandomTheme, findTheme } from "@/lib/zeroToCent/themes";

describe("THEMES bank", () => {
  it("has no duplicate ids", () => {
    const ids = THEMES.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("every theme has a non-empty label", () => {
    for (const t of THEMES) expect(t.label.length).toBeGreaterThan(0);
  });
});

describe("pickRandomTheme", () => {
  it("avoids already-used themes while alternatives remain", () => {
    const usedIds = THEMES.slice(0, THEMES.length - 1).map((t) => t.id);
    const picked = pickRandomTheme(usedIds);
    expect(picked.id).toBe(THEMES[THEMES.length - 1].id);
  });

  it("falls back to the full bank once every theme has been used", () => {
    const usedIds = THEMES.map((t) => t.id);
    const picked = pickRandomTheme(usedIds);
    expect(THEMES.some((t) => t.id === picked.id)).toBe(true);
  });
});

describe("findTheme", () => {
  it("finds a theme by id", () => {
    expect(findTheme(THEMES[0].id)?.id).toBe(THEMES[0].id);
  });

  it("returns undefined for an unknown id", () => {
    expect(findTheme("does-not-exist")).toBeUndefined();
  });
});
