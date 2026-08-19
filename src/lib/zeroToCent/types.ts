export interface ZeroToCentPlayer {
  id: string;
  name: string;
  totalScore: number;
}

export interface RoundAnswer {
  playerId: string;
  number: number;
  word: string | null;
}

export interface RankingError {
  aPlayerId: string;
  bPlayerId: string;
}

export interface RoundResult {
  round: number;
  theme: string;
  proposedOrder: string[]; // playerId[], lowest -> highest as arranged by the group
  realOrder: string[]; // playerId[], lowest -> highest by true secret number
  correctCount: number;
  perfect: boolean;
  errors: RankingError[];
  pointsAwarded: number;
}

// Each of REVEAL_NUMBER and ANSWER covers one player's private turn; the
// screen itself gates the hand-off with a "passe le téléphone" cover before
// showing anything sensitive (see the components, not the reducer).
export type Phase =
  | "SETUP"
  | "REVEAL_NUMBER"
  | "ANSWER"
  | "RANKING"
  | "REVEAL_RESULT"
  | "ROUND_SUMMARY"
  | "FINAL_SCORE";

export type ThemeMode = "random" | "fixed" | "custom";

export interface ZeroToCentConfig {
  totalRounds: number;
  themeMode: ThemeMode;
  fixedThemeId?: string;
  customTheme?: string;
}

export interface RoundState {
  round: number;
  theme: string;
  turnOrder: string[]; // playerId[], shared order for both the number sweep and the answer sweep
  answers: Record<string, RoundAnswer>;
  numberRevealIndex: number;
  answerIndex: number;
  proposedOrder: string[] | null;
  result: RoundResult | null;
}

export interface ZeroToCentState {
  phase: Phase;
  players: ZeroToCentPlayer[];
  config: ZeroToCentConfig;
  usedThemeIds: string[];
  round: RoundState | null;
  history: RoundResult[];
}
