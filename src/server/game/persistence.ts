import { prisma } from "@/server/database/prisma";
import type { RuntimePlayer, RoundRecord } from "./types";
import type { ScoreBreakdown } from "./scoring";
import type { GameConfig } from "@/lib/types";
import type { Identity } from "@/lib/types";

export async function createGameRecord(code: string, config: GameConfig) {
  const game = await prisma.game.create({
    data: {
      code,
      status: "LOBBY",
      maxPlayers: config.maxPlayers,
      undercoverCount: config.undercoverCount,
      difficulty: config.difficulty,
      category: config.category,
      clueSeconds: config.clueSeconds,
      discussionSeconds: config.discussionSeconds,
      votingSeconds: config.votingSeconds,
    },
  });
  return game.id;
}

export async function addPlayerRecord(
  gameId: string,
  identity: Identity,
  displayName: string,
  joinOrder: number,
  isHost: boolean
) {
  const player = await prisma.gamePlayer.create({
    data: {
      gameId,
      userId: identity.kind === "user" ? identity.userId : null,
      guestId: identity.kind === "guest" ? identity.guestId : null,
      guestName: identity.kind === "guest" ? displayName : null,
      isHost,
      joinOrder,
    },
  });
  return player.id;
}

export async function removePlayerRecord(playerId: string) {
  await prisma.gamePlayer.delete({ where: { id: playerId } }).catch(() => null);
}

export async function setHostRecord(playerId: string, isHost: boolean) {
  await prisma.gamePlayer.update({ where: { id: playerId }, data: { isHost } }).catch(() => null);
}

export async function startGameRecord(
  gameId: string,
  themeId: string | undefined,
  players: RuntimePlayer[]
) {
  await prisma.$transaction([
    prisma.game.update({
      where: { id: gameId },
      data: {
        status: "REVEAL",
        startedAt: new Date(),
        ...(themeId ? { themeId } : {}),
      },
    }),
    ...players.map((p) =>
      prisma.gamePlayer.update({
        where: { id: p.id },
        data: { role: p.role, word: p.word },
      })
    ),
  ]);
}

export async function setGameStatusRecord(gameId: string, status: string) {
  await prisma.game.update({ where: { id: gameId }, data: { status: status as never } });
}

export async function updateGameConfigRecord(gameId: string, config: GameConfig) {
  await prisma.game
    .update({
      where: { id: gameId },
      data: {
        maxPlayers: config.maxPlayers,
        undercoverCount: config.undercoverCount,
        difficulty: config.difficulty,
        category: config.category,
        clueSeconds: config.clueSeconds,
        discussionSeconds: config.discussionSeconds,
        votingSeconds: config.votingSeconds,
      },
    })
    .catch(() => null);
}

export async function createRoundRecord(gameId: string, number: number) {
  const round = await prisma.round.create({ data: { gameId, number } });
  return round.id;
}

export async function saveClueRecord(
  roundId: string,
  gamePlayerId: string,
  text: string,
  order: number
) {
  await prisma.clue.create({ data: { roundId, gamePlayerId, text, order } });
}

export async function saveVoteRecord(roundId: string, voterId: string, targetId: string) {
  await prisma.vote.create({ data: { roundId, voterId, targetId } });
}

export async function finishRoundRecord(roundId: string, eliminatedPlayerId: string | null) {
  await prisma.round.update({ where: { id: roundId }, data: { eliminatedPlayerId } });
}

export async function eliminatePlayerRecord(playerId: string) {
  await prisma.gamePlayer.update({ where: { id: playerId }, data: { isAlive: false } });
}

export async function setPlayerConnectionRecord(playerId: string, isConnected: boolean) {
  await prisma.gamePlayer
    .update({
      where: { id: playerId },
      data: { isConnected, disconnectedAt: isConnected ? null : new Date() },
    })
    .catch(() => null);
}

export async function finalizeGameRecord(
  gameId: string,
  winner: "CIVIL" | "UNDERCOVER",
  scores: ScoreBreakdown[],
  players: RuntimePlayer[],
  roundHistory: RoundRecord[]
) {
  await prisma.$transaction([
    prisma.game.update({
      where: { id: gameId },
      data: { status: "GAME_OVER", winner, endedAt: new Date() },
    }),
    ...scores.map((s) =>
      prisma.gamePlayer.update({
        where: { id: s.playerId },
        data: { scoreEarned: s.total },
      })
    ),
  ]);

  for (const player of players) {
    if (!player.userId) continue; // guests keep no persistent stats
    const score = scores.find((s) => s.playerId === player.id);
    const won = player.role === winner;

    const eliminatedByThem = roundHistory.filter((r) => {
      if (!r.eliminatedPlayerId) return false;
      const eliminated = players.find((p) => p.id === r.eliminatedPlayerId);
      if (eliminated?.role !== "UNDERCOVER") return false;
      return r.votes.some((v) => v.voterId === player.id && v.targetId === r.eliminatedPlayerId);
    }).length;

    await prisma.statistics.upsert({
      where: { userId: player.userId },
      create: {
        userId: player.userId,
        gamesPlayed: 1,
        wins: won ? 1 : 0,
        losses: won ? 0 : 1,
        totalScore: score?.total ?? 0,
        civilWins: won && player.role === "CIVIL" ? 1 : 0,
        undercoverWins: won && player.role === "UNDERCOVER" ? 1 : 0,
        playersEliminated: eliminatedByThem,
      },
      update: {
        gamesPlayed: { increment: 1 },
        wins: { increment: won ? 1 : 0 },
        losses: { increment: won ? 0 : 1 },
        totalScore: { increment: score?.total ?? 0 },
        civilWins: { increment: won && player.role === "CIVIL" ? 1 : 0 },
        undercoverWins: { increment: won && player.role === "UNDERCOVER" ? 1 : 0 },
        playersEliminated: { increment: eliminatedByThem },
      },
    });
  }
}
