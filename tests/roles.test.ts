import { describe, it, expect } from "vitest";
import { assignRoles } from "@/server/game/roles";
import type { RuntimePlayer } from "@/server/game/types";

function makePlayers(count: number): RuntimePlayer[] {
  return Array.from({ length: count }, (_, i) => ({
    id: `p${i}`,
    userId: null,
    guestId: `g${i}`,
    displayName: `Player${i}`,
    isHost: i === 0,
    isAlive: true,
    isConnected: true,
    socketId: null,
    disconnectedAt: null,
    joinOrder: i,
    role: null,
    word: null,
    clue: null,
    votedFor: null,
  }));
}

describe("assignRoles", () => {
  it("assigns exactly undercoverCount undercover players", () => {
    const players = makePlayers(6);
    assignRoles(players, 2, "Forêt", "Jungle");

    const undercover = players.filter((p) => p.role === "UNDERCOVER");
    const civil = players.filter((p) => p.role === "CIVIL");

    expect(undercover).toHaveLength(2);
    expect(civil).toHaveLength(4);
  });

  it("gives every civil the civil word and every undercover the undercover word", () => {
    const players = makePlayers(8);
    assignRoles(players, 3, "Forêt", "Jungle");

    for (const p of players) {
      if (p.role === "CIVIL") expect(p.word).toBe("Forêt");
      if (p.role === "UNDERCOVER") expect(p.word).toBe("Jungle");
    }
  });

  it("never assigns a word from the wrong role", () => {
    const players = makePlayers(10);
    assignRoles(players, 4, "Chat", "Tigre");
    for (const p of players) {
      expect(p.word === "Chat" || p.word === "Tigre").toBe(true);
      if (p.word === "Chat") expect(p.role).toBe("CIVIL");
      if (p.word === "Tigre") expect(p.role).toBe("UNDERCOVER");
    }
  });

  it("produces different assignments across calls (randomized)", () => {
    // Not a strict guarantee, but with 10 players and many trials the
    // Undercover set should not always land on the same players.
    const seen = new Set<string>();
    for (let trial = 0; trial < 20; trial++) {
      const players = makePlayers(10);
      assignRoles(players, 1, "A", "B");
      const undercoverId = players.find((p) => p.role === "UNDERCOVER")!.id;
      seen.add(undercoverId);
    }
    expect(seen.size).toBeGreaterThan(1);
  });
});
