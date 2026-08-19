import { generateSecretNumbers } from "./numbers";
import { pickRandomTheme, findTheme } from "./themes";
import { compareRankings } from "./ranking";
import { computeRoundPoints } from "./scoring";
import type {
  ZeroToCentState,
  ZeroToCentConfig,
  RoundState,
  RoundAnswer,
} from "./types";

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function resolveTheme(
  config: ZeroToCentConfig,
  usedThemeIds: string[]
): { label: string; usedId?: string } {
  if (config.themeMode === "custom" && config.customTheme?.trim()) {
    return { label: config.customTheme.trim() };
  }
  if (config.themeMode === "fixed" && config.fixedThemeId) {
    const fixed = findTheme(config.fixedThemeId);
    if (fixed) return { label: fixed.label, usedId: fixed.id };
  }
  const picked = pickRandomTheme(usedThemeIds);
  return { label: picked.label, usedId: picked.id };
}

function startRound(
  roundNumber: number,
  playerIds: string[],
  config: ZeroToCentConfig,
  usedThemeIds: string[]
): { round: RoundState; usedThemeId?: string } {
  const numbers = generateSecretNumbers(playerIds.length);
  const turnOrder = shuffle(playerIds);
  const answers: Record<string, RoundAnswer> = {};
  turnOrder.forEach((playerId, i) => {
    answers[playerId] = { playerId, number: numbers[i], word: null };
  });
  const { label, usedId } = resolveTheme(config, usedThemeIds);

  return {
    round: {
      round: roundNumber,
      theme: label,
      turnOrder,
      answers,
      numberRevealIndex: 0,
      answerIndex: 0,
      proposedOrder: null,
      result: null,
    },
    usedThemeId: usedId,
  };
}

export const initialState: ZeroToCentState = {
  phase: "SETUP",
  players: [],
  config: { totalRounds: 3, themeMode: "random" },
  usedThemeIds: [],
  round: null,
  history: [],
};

export type ZeroToCentAction =
  | { type: "START_GAME"; playerNames: string[]; config: ZeroToCentConfig }
  | { type: "ACK_NUMBER" }
  | { type: "SUBMIT_ANSWER"; word: string }
  | { type: "SET_PROPOSED_ORDER"; order: string[] }
  | { type: "CONFIRM_RANKING" }
  | { type: "CONTINUE_AFTER_REVEAL" }
  | { type: "NEXT_ROUND" }
  | { type: "RESTART" }
  | { type: "HYDRATE"; state: ZeroToCentState };

export function zeroToCentReducer(
  state: ZeroToCentState,
  action: ZeroToCentAction
): ZeroToCentState {
  switch (action.type) {
    case "HYDRATE":
      return action.state;

    case "RESTART":
      return initialState;

    case "START_GAME": {
      const names = action.playerNames.map((n) => n.trim()).filter(Boolean);
      if (names.length < MIN_PLAYERS) return state;

      const players = names.map((name, i) => ({
        id: `p${i}-${Math.random().toString(36).slice(2, 8)}`,
        name,
        totalScore: 0,
      }));
      const { round, usedThemeId } = startRound(1, players.map((p) => p.id), action.config, []);

      return {
        phase: "REVEAL_NUMBER",
        players,
        config: action.config,
        usedThemeIds: usedThemeId ? [usedThemeId] : [],
        round,
        history: [],
      };
    }

    case "ACK_NUMBER": {
      if (state.phase !== "REVEAL_NUMBER" || !state.round) return state;
      const nextIndex = state.round.numberRevealIndex + 1;
      if (nextIndex < state.round.turnOrder.length) {
        return { ...state, round: { ...state.round, numberRevealIndex: nextIndex } };
      }
      return {
        ...state,
        phase: "ANSWER",
        round: { ...state.round, numberRevealIndex: nextIndex },
      };
    }

    case "SUBMIT_ANSWER": {
      if (state.phase !== "ANSWER" || !state.round) return state;
      const word = action.word.trim().slice(0, 60);
      if (!word) return state;

      const currentPlayerId = state.round.turnOrder[state.round.answerIndex];
      const answers = {
        ...state.round.answers,
        [currentPlayerId]: { ...state.round.answers[currentPlayerId], word },
      };
      const nextIndex = state.round.answerIndex + 1;

      if (nextIndex < state.round.turnOrder.length) {
        return { ...state, round: { ...state.round, answers, answerIndex: nextIndex } };
      }
      return {
        ...state,
        phase: "RANKING",
        round: {
          ...state.round,
          answers,
          answerIndex: nextIndex,
          proposedOrder: [...state.round.turnOrder],
        },
      };
    }

    case "SET_PROPOSED_ORDER": {
      if (state.phase !== "RANKING" || !state.round) return state;
      return { ...state, round: { ...state.round, proposedOrder: action.order } };
    }

    case "CONFIRM_RANKING": {
      if (state.phase !== "RANKING" || !state.round || !state.round.proposedOrder) return state;
      const { proposedOrder, answers, theme, round: roundNumber } = state.round;

      const comparison = compareRankings(proposedOrder, answers);
      const mismatched = proposedOrder.length - comparison.correctCount;
      const points = computeRoundPoints(mismatched);

      const result = {
        round: roundNumber,
        theme,
        proposedOrder,
        realOrder: comparison.realOrder,
        correctCount: comparison.correctCount,
        perfect: comparison.perfect,
        errors: comparison.errors,
        pointsAwarded: points,
      };

      const players = state.players.map((p) => ({ ...p, totalScore: p.totalScore + points }));

      return {
        ...state,
        phase: "REVEAL_RESULT",
        players,
        round: { ...state.round, result },
      };
    }

    case "CONTINUE_AFTER_REVEAL": {
      if (state.phase !== "REVEAL_RESULT" || !state.round?.result) return state;
      return {
        ...state,
        phase: "ROUND_SUMMARY",
        history: [...state.history, state.round.result],
      };
    }

    case "NEXT_ROUND": {
      if (state.phase !== "ROUND_SUMMARY" || !state.round) return state;
      const isLastRound = state.history.length >= state.config.totalRounds;
      if (isLastRound) {
        return { ...state, phase: "FINAL_SCORE" };
      }
      const { round, usedThemeId } = startRound(
        state.round.round + 1,
        state.players.map((p) => p.id),
        state.config,
        state.usedThemeIds
      );
      return {
        ...state,
        phase: "REVEAL_NUMBER",
        round,
        usedThemeIds: usedThemeId ? [...state.usedThemeIds, usedThemeId] : state.usedThemeIds,
      };
    }

    default:
      return state;
  }
}
