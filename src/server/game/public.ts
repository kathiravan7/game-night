import type { RuntimeGame } from "./types";
import type { PublicGameState, PublicPlayer } from "@/lib/types";

// The one and only place allowed to turn server game state into something
// sent to clients. Deliberately never touches `role` or `word` — those go
// out through a separate, per-socket channel (see websocket handlers).
export function toPublicState(game: RuntimeGame): PublicGameState {
  const players: PublicPlayer[] = Array.from(game.players.values())
    .sort((a, b) => a.joinOrder - b.joinOrder)
    .map((p) => ({
      id: p.id,
      displayName: p.displayName,
      isHost: p.isHost,
      isAlive: p.isAlive,
      isConnected: p.isConnected,
      joinOrder: p.joinOrder,
      hasSubmittedClue: game.status === "CLUES" ? p.clue !== null : undefined,
      hasVoted: game.status === "VOTING" ? p.votedFor !== null : undefined,
    }));

  const hostPlayer = Array.from(game.players.values()).find((p) => p.isHost);

  const currentTurnPlayerId =
    game.status === "CLUES" ? (game.clueOrder[game.clueTurnIndex] ?? null) : null;

  const clues =
    game.status === "CLUES" || game.status === "DISCUSSION" || game.status === "VOTING" || game.status === "RESULTS"
      ? game.clueOrder
          .map((playerId, order) => {
            const player = game.players.get(playerId);
            if (!player?.clue) return null;
            return { playerId, text: player.clue, order };
          })
          .filter((c): c is { playerId: string; text: string; order: number } => c !== null)
      : [];

  return {
    code: game.code,
    status: game.status,
    config: game.config,
    players,
    currentRound: game.currentRound,
    hostPlayerId: hostPlayer?.id ?? "",
    category: game.category ?? undefined,
    clues,
    currentTurnPlayerId,
    phaseEndsAt: game.phaseEndsAt,
    votingResults: game.votingResults ?? undefined,
    eliminatedPlayerId: game.eliminatedThisRound?.playerId ?? null,
    eliminatedRole: game.eliminatedThisRound?.role ?? null,
    winner: game.winner,
    finalScores: game.finalScores ?? undefined,
  };
}
