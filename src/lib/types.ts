// Identity of whoever is making a request: either a logged-in account, or a
// guest playing without one. The server never trusts anything else about who
// a request comes from — this is always derived from the signed `identity`
// cookie, never from a client-supplied field.
export type Identity =
  | { kind: "user"; userId: string; username: string }
  | { kind: "guest"; guestId: string; name: string };

export type GameStatus =
  | "LOBBY"
  | "REVEAL"
  | "CLUES"
  | "DISCUSSION"
  | "VOTING"
  | "RESULTS"
  | "NEXT_ROUND"
  | "GAME_OVER";

export type PlayerRole = "CIVIL" | "UNDERCOVER";

export interface PublicPlayer {
  id: string;
  displayName: string;
  isHost: boolean;
  isAlive: boolean;
  isConnected: boolean;
  joinOrder: number;
  hasSubmittedClue?: boolean;
  hasVoted?: boolean;
}

export interface GameConfig {
  maxPlayers: number;
  undercoverCount: number;
  difficulty: string;
  category: string;
  clueSeconds: number;
  discussionSeconds: number;
  votingSeconds: number;
}

export interface PublicGameState {
  code: string;
  status: GameStatus;
  config: GameConfig;
  players: PublicPlayer[];
  currentRound: number;
  hostPlayerId: string;
  category?: string;
  clues: { playerId: string; text: string; order: number }[];
  currentTurnPlayerId?: string | null;
  phaseEndsAt: number | null; // epoch ms, server-authoritative countdown target
  votingResults?: { targetId: string; votes: number }[];
  eliminatedPlayerId?: string | null;
  eliminatedRole?: PlayerRole | null;
  winner?: "CIVIL" | "UNDERCOVER" | null;
  finalScores?: { playerId: string; total: number; details: { label: string; points: number }[] }[];
}

export interface MyRoleInfo {
  role: PlayerRole;
  word: string;
}
