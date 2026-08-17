import type { GameConfig, GameStatus, PlayerRole } from "@/lib/types";

export interface RuntimePlayer {
  id: string; // GamePlayer.id
  userId: string | null;
  guestId: string | null;
  displayName: string;
  isHost: boolean;
  isAlive: boolean;
  isConnected: boolean;
  socketId: string | null;
  disconnectedAt: number | null;
  joinOrder: number;
  role: PlayerRole | null;
  word: string | null;
  clue: string | null;
  votedFor: string | null; // playerId this player voted for, this round
}

export interface RuntimeGame {
  id: string;
  code: string;
  status: GameStatus;
  config: GameConfig;
  players: Map<string, RuntimePlayer>;
  joinOrderCounter: number;
  currentRound: number;
  currentRoundDbId: string | null;
  clueOrder: string[];
  clueTurnIndex: number;
  category: string | null;
  civilWord: string | null;
  undercoverWord: string | null;
  eliminatedThisRound: { playerId: string; role: PlayerRole } | null;
  votingResults: { targetId: string; votes: number }[] | null;
  winner: "CIVIL" | "UNDERCOVER" | null;
  finalScores: { playerId: string; total: number; details: { label: string; points: number }[] }[] | null;
  phaseEndsAt: number | null;
  phaseTimer: ReturnType<typeof setTimeout> | null;
  usedThemes: { civilWord: string; undercoverWord: string }[];
  roundHistory: RoundRecord[];
  createdAt: number;
}

export interface RoundRecord {
  round: number;
  votes: { voterId: string; targetId: string }[];
  eliminatedPlayerId: string | null;
}

export class GameError extends Error {
  constructor(
    message: string,
    public code: string = "GAME_ERROR"
  ) {
    super(message);
    this.name = "GameError";
  }
}
