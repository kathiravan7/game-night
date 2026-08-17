import { describe, it, expect } from "vitest";
import { buildConfig, clampUndercoverToPlayerCount, DEFAULT_CONFIG } from "@/server/game/config";

describe("buildConfig", () => {
  it("fills in defaults when nothing is provided", () => {
    expect(buildConfig(undefined)).toEqual(DEFAULT_CONFIG);
  });

  it("clamps maxPlayers into [3, 10]", () => {
    expect(buildConfig({ maxPlayers: 1 }).maxPlayers).toBe(3);
    expect(buildConfig({ maxPlayers: 99 }).maxPlayers).toBe(10);
    expect(buildConfig({ maxPlayers: 6 }).maxPlayers).toBe(6);
  });

  it("clamps undercoverCount so civils always outnumber them at config time", () => {
    const config = buildConfig({ maxPlayers: 4, undercoverCount: 10 });
    // floor((4-1)/2) = 1
    expect(config.undercoverCount).toBe(1);
  });

  it("rejects an invalid difficulty and falls back to the default", () => {
    expect(buildConfig({ difficulty: "impossible" }).difficulty).toBe(DEFAULT_CONFIG.difficulty);
  });

  it("clamps phase durations to sane bounds", () => {
    const config = buildConfig({ clueSeconds: 1, discussionSeconds: 1, votingSeconds: 1 });
    expect(config.clueSeconds).toBeGreaterThanOrEqual(15);
    expect(config.discussionSeconds).toBeGreaterThanOrEqual(30);
    expect(config.votingSeconds).toBeGreaterThanOrEqual(15);
  });
});

describe("clampUndercoverToPlayerCount", () => {
  it("re-clamps against the actual number of joined players", () => {
    const config = buildConfig({ maxPlayers: 10, undercoverCount: 4 });
    // Only 5 players actually joined -> floor((5-1)/2) = 2
    expect(clampUndercoverToPlayerCount(config, 5)).toBe(2);
  });

  it("never returns less than 1", () => {
    const config = buildConfig({ undercoverCount: 1 });
    expect(clampUndercoverToPlayerCount(config, 3)).toBeGreaterThanOrEqual(1);
  });
});
