import { describe, it, expect } from "vitest";
import * as engine from "@/server/game/engine";
import { getGameByCode } from "@/server/game/store";
import { toPublicState } from "@/server/game/public";
import { GameError } from "@/server/game/types";
import type { Identity } from "@/lib/types";
import { prisma } from "@/server/database/prisma";

function guest(id: string, name: string): Identity {
  return { kind: "guest", guestId: id, name };
}

// Fast phase durations so tests never wait on the real timers — every phase
// in these tests is driven explicitly by calling the engine, never by
// letting a clueSeconds/discussionSeconds/votingSeconds timer expire.
const FAST_CONFIG = { maxPlayers: 10, undercoverCount: 1, clueSeconds: 15, discussionSeconds: 30, votingSeconds: 15 };

async function setupThreePlayerGame() {
  const { game, hostPlayerId } = await engine.createGame(guest("g-host", "Lucas"), "Lucas", FAST_CONFIG);
  const { playerId: p2 } = await engine.joinOrReconnect(game.code, guest("g-2", "Emma"), "Emma");
  const { playerId: p3 } = await engine.joinOrReconnect(game.code, guest("g-3", "Thomas"), "Thomas");
  return { code: game.code, hostPlayerId, p2, p3 };
}

describe("engine: create & join", () => {
  it("creates a game with the host as the only player, in LOBBY", async () => {
    const { game, hostPlayerId } = await engine.createGame(guest("g1", "Lucas"), "Lucas", undefined);
    expect(game.status).toBe("LOBBY");
    expect(game.players.size).toBe(1);
    expect(game.players.get(hostPlayerId)?.isHost).toBe(true);
  });

  it("lets other players join by code", async () => {
    const { code } = await setupThreePlayerGame();
    const game = getGameByCode(code)!;
    expect(game.players.size).toBe(3);
  });

  it("rejects joining with a duplicate display name", async () => {
    const { game } = await engine.createGame(guest("g1", "Lucas"), "Lucas", undefined);
    await expect(
      engine.joinOrReconnect(game.code, guest("g2", "lucas"), "lucas")
    ).rejects.toThrow(GameError);
  });

  it("treats a second join with the same identity as a reconnect, not a new player", async () => {
    const { game, hostPlayerId } = await engine.createGame(guest("g1", "Lucas"), "Lucas", undefined);
    const { playerId, isReconnect } = await engine.joinOrReconnect(game.code, guest("g1", "Lucas"), "Lucas");
    expect(isReconnect).toBe(true);
    expect(playerId).toBe(hostPlayerId);
    expect(getGameByCode(game.code)!.players.size).toBe(1);
  });

  it("rejects joining a game that doesn't exist", async () => {
    await expect(engine.joinOrReconnect("ZZZZ", guest("g1", "X"), "X")).rejects.toThrow(GameError);
  });
});

describe("engine: starting a game", () => {
  it("refuses to start with fewer than 3 players", async () => {
    const { game, hostPlayerId } = await engine.createGame(guest("g1", "Lucas"), "Lucas", undefined);
    await engine.joinOrReconnect(game.code, guest("g2", "Emma"), "Emma");
    await expect(engine.startGame(game.code, hostPlayerId)).rejects.toThrow(GameError);
  });

  it("refuses to start for a non-host player", async () => {
    const { code, p2 } = await setupThreePlayerGame();
    await expect(engine.startGame(code, p2)).rejects.toThrow(GameError);
  });

  it("assigns exactly one Undercover among 3 players and moves to REVEAL", async () => {
    const { code, hostPlayerId, p2, p3 } = await setupThreePlayerGame();
    await engine.startGame(code, hostPlayerId);

    const game = getGameByCode(code)!;
    expect(game.status).toBe("REVEAL");

    const roles = [hostPlayerId, p2, p3].map((id) => game.players.get(id)!.role);
    expect(roles.filter((r) => r === "UNDERCOVER")).toHaveLength(1);
    expect(roles.filter((r) => r === "CIVIL")).toHaveLength(2);
  });

  it("never leaks any player's role/word through the broadcast (public) state", async () => {
    const { code, hostPlayerId, p2 } = await setupThreePlayerGame();
    await engine.startGame(code, hostPlayerId);

    const hostRole = engine.getMyRole(code, hostPlayerId);
    const p2Role = engine.getMyRole(code, p2);
    expect(hostRole).not.toBeNull();
    expect(p2Role).not.toBeNull();

    const publicState = toPublicState(getGameByCode(code)!);
    const serialized = JSON.stringify(publicState);
    // The broadcast state must never contain the secret words or role labels
    // — only the private, per-socket role:reveal channel (getMyRole) may.
    expect(serialized).not.toContain(hostRole!.word);
    expect(serialized).not.toContain("UNDERCOVER");
    expect(serialized).not.toContain("CIVIL");
  });
});

describe("engine: clues phase", () => {
  it("enforces turn order — only the current player may submit", async () => {
    const { code, hostPlayerId, p2, p3 } = await setupThreePlayerGame();
    await engine.startGame(code, hostPlayerId);
    const game = getGameByCode(code)!;
    // fast-forward straight to CLUES for this test by simulating reveal end
    game.status = "CLUES";
    game.clueOrder = [hostPlayerId, p2, p3];
    game.clueTurnIndex = 0;

    const notMyTurn = [p2, p3].filter((id) => id !== game.clueOrder[0]);
    for (const id of notMyTurn) {
      await expect(engine.submitClue(code, id, "test")).rejects.toThrow(GameError);
    }
    await expect(engine.submitClue(code, game.clueOrder[0], "indice valide")).resolves.toBeUndefined();
  });

  it("advances to DISCUSSION once every alive player has gone", async () => {
    const { code, hostPlayerId, p2, p3 } = await setupThreePlayerGame();
    await engine.startGame(code, hostPlayerId);
    const game = getGameByCode(code)!;
    game.status = "CLUES";
    game.clueOrder = [hostPlayerId, p2, p3];
    game.clueTurnIndex = 0;

    for (const id of [hostPlayerId, p2, p3]) {
      await engine.submitClue(code, id, `indice-${id}`);
    }
    expect(getGameByCode(code)!.status).toBe("DISCUSSION");
  });
});

describe("engine: voting", () => {
  async function toVoting() {
    const { code, hostPlayerId, p2, p3 } = await setupThreePlayerGame();
    await engine.startGame(code, hostPlayerId);
    const game = getGameByCode(code)!;
    game.status = "VOTING";
    return { code, hostPlayerId, p2, p3 };
  }

  it("rejects voting for yourself", async () => {
    const { code, hostPlayerId } = await toVoting();
    await expect(engine.submitVote(code, hostPlayerId, hostPlayerId)).rejects.toThrow(GameError);
  });

  it("rejects a second vote from the same player", async () => {
    const { code, hostPlayerId, p2 } = await toVoting();
    await engine.submitVote(code, hostPlayerId, p2);
    await expect(engine.submitVote(code, hostPlayerId, p2)).rejects.toThrow(GameError);
  });

  it("rejects voting for a nonexistent player", async () => {
    const { code, hostPlayerId } = await toVoting();
    await expect(engine.submitVote(code, hostPlayerId, "does-not-exist")).rejects.toThrow(GameError);
  });

  it("rejects voting for an already-eliminated player", async () => {
    const { code, hostPlayerId, p3 } = await toVoting();
    getGameByCode(code)!.players.get(p3)!.isAlive = false;
    await expect(engine.submitVote(code, hostPlayerId, p3)).rejects.toThrow(GameError);
  });

  it("eliminates the player with the most votes once everyone has voted", async () => {
    const { code, hostPlayerId, p2, p3 } = await toVoting();
    await engine.submitVote(code, hostPlayerId, p2);
    await engine.submitVote(code, p3, p2);
    await engine.submitVote(code, p2, hostPlayerId);

    const game = getGameByCode(code)!;
    expect(game.status).toBe("RESULTS");
    expect(game.players.get(p2)!.isAlive).toBe(false);
    expect(game.eliminatedThisRound?.playerId).toBe(p2);
  });

  it("declares no elimination on an exact tie", async () => {
    const { game, hostPlayerId: a } = await engine.createGame(guest("g1", "A"), "A", FAST_CONFIG);
    const { playerId: b } = await engine.joinOrReconnect(game.code, guest("g2", "B"), "B");
    const { playerId: c } = await engine.joinOrReconnect(game.code, guest("g3", "C"), "C");
    const { playerId: d } = await engine.joinOrReconnect(game.code, guest("g4", "D"), "D");
    await engine.startGame(game.code, a);
    const runtime = getGameByCode(game.code)!;
    runtime.status = "VOTING";

    // c gets 2 votes (from a, d), a gets 2 votes (from b, c) -> exact tie
    await engine.submitVote(game.code, a, c);
    await engine.submitVote(game.code, d, c);
    await engine.submitVote(game.code, b, a);
    await engine.submitVote(game.code, c, a);

    expect(runtime.status).toBe("RESULTS");
    expect(runtime.eliminatedThisRound).toBeNull();
    expect(runtime.players.get(a)!.isAlive).toBe(true);
    expect(runtime.players.get(c)!.isAlive).toBe(true);
  });
});

async function waitForStatus(code: string, status: string, timeoutMs = 12000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (getGameByCode(code)?.status === status) return;
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`Timed out waiting for status ${status}`);
}

describe("engine: full round to victory", () => {
  it("ends the game and declares CIVIL winner once the sole Undercover is voted out", async () => {
    const { code, hostPlayerId, p2, p3 } = await setupThreePlayerGame();
    await engine.startGame(code, hostPlayerId);
    const game = getGameByCode(code)!;

    const allIds = [hostPlayerId, p2, p3];
    const undercoverId = allIds.find((id) => game.players.get(id)!.role === "UNDERCOVER")!;
    const civilIds = allIds.filter((id) => id !== undercoverId);

    game.status = "VOTING";
    // Both civils vote for the Undercover; the Undercover votes for a civil
    // (voting for themselves would be rejected) — Undercover still loses 2-1.
    for (const voterId of civilIds) {
      await engine.submitVote(code, voterId, undercoverId);
    }
    await engine.submitVote(code, undercoverId, civilIds[0]);

    expect(game.status).toBe("RESULTS");
    expect(game.players.get(undercoverId)!.isAlive).toBe(false);

    // RESULTS -> GAME_OVER happens on the server's own timer (a few seconds);
    // wait for the real transition rather than reaching into private engine
    // internals.
    await waitForStatus(code, "GAME_OVER");
    expect(game.winner).toBe("CIVIL");
    expect(game.finalScores).not.toBeNull();
  }, 15000);
});

describe("engine: persistence", () => {
  it("persists the created game and its players to Postgres", async () => {
    const { game, hostPlayerId } = await engine.createGame(guest("g1", "Lucas"), "Lucas", undefined);
    const dbGame = await prisma.game.findUnique({ where: { id: game.id } });
    const dbPlayer = await prisma.gamePlayer.findUnique({ where: { id: hostPlayerId } });
    expect(dbGame?.code).toBe(game.code);
    expect(dbPlayer?.isHost).toBe(true);
  });
});
