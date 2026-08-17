import { describe, it, expect } from "vitest";
import { calculateScore, SCORE_TABLE } from "@/server/game/scoring";
import type { RuntimePlayer, RoundRecord } from "@/server/game/types";

function player(id: string, role: "CIVIL" | "UNDERCOVER", isAlive: boolean): RuntimePlayer {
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

describe("calculateScore", () => {
  it("rewards civils who win with the win bonus, a good vote, and survival", () => {
    const players = [player("civil1", "CIVIL", true), player("under1", "UNDERCOVER", false)];
    const history: RoundRecord[] = [
      { round: 1, votes: [{ voterId: "civil1", targetId: "under1" }], eliminatedPlayerId: "under1" },
    ];

    const scores = calculateScore(players, history, "CIVIL");
    const civilScore = scores.find((s) => s.playerId === "civil1")!;

    expect(civilScore.total).toBe(
      SCORE_TABLE.civilWin + SCORE_TABLE.civilGoodVote + SCORE_TABLE.civilSurvivalPerRound
    );
  });

  it("gives the eliminated undercover no win bonus and no further survival credit", () => {
    const players = [player("civil1", "CIVIL", true), player("under1", "UNDERCOVER", false)];
    const history: RoundRecord[] = [
      { round: 1, votes: [{ voterId: "civil1", targetId: "under1" }], eliminatedPlayerId: "under1" },
    ];

    const scores = calculateScore(players, history, "CIVIL");
    const underScore = scores.find((s) => s.playerId === "under1")!;

    expect(underScore.total).toBe(0);
  });

  it("rewards a surviving, undetected undercover with win + survival + deception bonuses", () => {
    const players = [player("civil1", "CIVIL", false), player("under1", "UNDERCOVER", true)];
    const history: RoundRecord[] = [
      { round: 1, votes: [{ voterId: "civil1", targetId: "civil1" }], eliminatedPlayerId: "civil1" },
    ];

    const scores = calculateScore(players, history, "UNDERCOVER");
    const underScore = scores.find((s) => s.playerId === "under1")!;

    expect(underScore.total).toBe(
      SCORE_TABLE.undercoverWin +
        SCORE_TABLE.undercoverSurvivalPerRound +
        SCORE_TABLE.undercoverDeceptionPerRound
    );
  });

  it("does not award a good-vote bonus for voting the wrong player", () => {
    const players = [
      player("civil1", "CIVIL", true),
      player("civil2", "CIVIL", false),
      player("under1", "UNDERCOVER", true),
    ];
    const history: RoundRecord[] = [
      { round: 1, votes: [{ voterId: "civil1", targetId: "civil2" }], eliminatedPlayerId: "civil2" },
    ];

    const scores = calculateScore(players, history, "UNDERCOVER");
    const civilScore = scores.find((s) => s.playerId === "civil1")!;
    expect(civilScore.details.some((d) => d.label.startsWith("Bon vote"))).toBe(false);
  });
});
