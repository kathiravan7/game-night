import { describe, it, expect } from "vitest";
import { checkVictory } from "@/server/game/victory";
import type { RuntimePlayer } from "@/server/game/types";

function player(role: "CIVIL" | "UNDERCOVER", isAlive: boolean, id: string): RuntimePlayer {
  return {
    id,
    userId: null,
    guestId: id,
    displayName: id,
    isHost: false,
    isAlive,
    isConnected: true,
    socketId: null,
    disconnectedAt: null,
    joinOrder: 0,
    role,
    word: "x",
    clue: null,
    votedFor: null,
  };
}

describe("checkVictory", () => {
  it("returns null while both sides still have living members and civils outnumber undercover", () => {
    const players = [
      player("CIVIL", true, "a"),
      player("CIVIL", true, "b"),
      player("CIVIL", true, "c"),
      player("UNDERCOVER", true, "d"),
    ];
    expect(checkVictory(players)).toBeNull();
  });

  it("declares CIVIL winner once all Undercover are eliminated", () => {
    const players = [
      player("CIVIL", true, "a"),
      player("CIVIL", true, "b"),
      player("UNDERCOVER", false, "c"),
    ];
    expect(checkVictory(players)).toBe("CIVIL");
  });

  it("declares UNDERCOVER winner once they equal the number of alive Civils", () => {
    const players = [
      player("CIVIL", true, "a"),
      player("UNDERCOVER", true, "b"),
      player("CIVIL", false, "c"),
    ];
    expect(checkVictory(players)).toBe("UNDERCOVER");
  });

  it("declares UNDERCOVER winner once they outnumber alive Civils", () => {
    const players = [
      player("CIVIL", true, "a"),
      player("UNDERCOVER", true, "b"),
      player("UNDERCOVER", true, "c"),
    ];
    expect(checkVictory(players)).toBe("UNDERCOVER");
  });

  it("ignores eliminated players entirely when counting", () => {
    const players = [
      player("CIVIL", false, "a"),
      player("CIVIL", true, "b"),
      player("UNDERCOVER", false, "c"),
    ];
    // only b is alive, no undercover alive -> civils win
    expect(checkVictory(players)).toBe("CIVIL");
  });
});
