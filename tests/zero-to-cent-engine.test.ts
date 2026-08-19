import { describe, it, expect } from "vitest";
import {
  zeroToCentReducer,
  initialState,
  MIN_PLAYERS,
} from "@/lib/zeroToCent/engine";
import type { ZeroToCentState } from "@/lib/zeroToCent/types";

const CONFIG = { totalRounds: 2, themeMode: "random" as const };

function start(names: string[], state: ZeroToCentState = initialState) {
  return zeroToCentReducer(state, { type: "START_GAME", playerNames: names, config: CONFIG });
}

function playThroughToRanking(state: ZeroToCentState): ZeroToCentState {
  let s = state;
  while (s.phase === "REVEAL_NUMBER") {
    s = zeroToCentReducer(s, { type: "ACK_NUMBER" });
  }
  while (s.phase === "ANSWER") {
    s = zeroToCentReducer(s, { type: "SUBMIT_ANSWER", word: "mot" });
  }
  return s;
}

describe("zeroToCentReducer: setup", () => {
  it("refuses to start with fewer than MIN_PLAYERS", () => {
    const names = Array.from({ length: MIN_PLAYERS - 1 }, (_, i) => `P${i}`);
    const state = start(names);
    expect(state.phase).toBe("SETUP");
  });

  it("starts the game in REVEAL_NUMBER with one round set up per player", () => {
    const state = start(["Lucas", "Emma", "Thomas"]);
    expect(state.phase).toBe("REVEAL_NUMBER");
    expect(state.players).toHaveLength(3);
    expect(state.round?.turnOrder).toHaveLength(3);
    expect(Object.keys(state.round?.answers ?? {})).toHaveLength(3);
  });

  it("assigns every player a distinct secret number", () => {
    const state = start(["Lucas", "Emma", "Thomas", "Adele"]);
    const numbers = Object.values(state.round!.answers).map((a) => a.number);
    expect(new Set(numbers).size).toBe(numbers.length);
  });

  it("trims blank names and still enforces the minimum", () => {
    const state = start(["Lucas", "  ", "Emma", ""]);
    // only 2 real names survive filtering -> below MIN_PLAYERS -> stays in SETUP
    expect(state.phase).toBe("SETUP");
  });
});

describe("zeroToCentReducer: number reveal sweep", () => {
  it("advances through every player before moving to ANSWER", () => {
    let state = start(["Lucas", "Emma", "Thomas"]);
    expect(state.phase).toBe("REVEAL_NUMBER");
    state = zeroToCentReducer(state, { type: "ACK_NUMBER" });
    expect(state.phase).toBe("REVEAL_NUMBER");
    state = zeroToCentReducer(state, { type: "ACK_NUMBER" });
    expect(state.phase).toBe("REVEAL_NUMBER");
    state = zeroToCentReducer(state, { type: "ACK_NUMBER" });
    expect(state.phase).toBe("ANSWER");
  });
});

describe("zeroToCentReducer: answer sweep", () => {
  it("rejects an empty answer", () => {
    let state = start(["Lucas", "Emma", "Thomas"]);
    state = zeroToCentReducer(state, { type: "ACK_NUMBER" });
    state = zeroToCentReducer(state, { type: "ACK_NUMBER" });
    state = zeroToCentReducer(state, { type: "ACK_NUMBER" });
    expect(state.phase).toBe("ANSWER");
    const before = state;
    state = zeroToCentReducer(state, { type: "SUBMIT_ANSWER", word: "   " });
    expect(state).toBe(before); // untouched
  });

  it("moves to RANKING once every player has answered, seeded with turn order", () => {
    let state = start(["Lucas", "Emma", "Thomas"]);
    while (state.phase === "REVEAL_NUMBER") state = zeroToCentReducer(state, { type: "ACK_NUMBER" });
    state = zeroToCentReducer(state, { type: "SUBMIT_ANSWER", word: "un" });
    state = zeroToCentReducer(state, { type: "SUBMIT_ANSWER", word: "deux" });
    state = zeroToCentReducer(state, { type: "SUBMIT_ANSWER", word: "trois" });
    expect(state.phase).toBe("RANKING");
    expect(state.round?.proposedOrder).toEqual(state.round?.turnOrder);
  });
});

describe("zeroToCentReducer: ranking & reveal", () => {
  it("awards 3 points to everyone for a perfect ranking", () => {
    let state = start(["Lucas", "Emma", "Thomas"]);
    state = playThroughToRanking(state);
    const real = [...state.round!.proposedOrder!].sort(
      (a, b) => state.round!.answers[a].number - state.round!.answers[b].number
    );
    state = zeroToCentReducer(state, { type: "SET_PROPOSED_ORDER", order: real });
    state = zeroToCentReducer(state, { type: "CONFIRM_RANKING" });

    expect(state.phase).toBe("REVEAL_RESULT");
    expect(state.round?.result?.perfect).toBe(true);
    expect(state.round?.result?.pointsAwarded).toBe(3);
    for (const p of state.players) expect(p.totalScore).toBe(3);
  });

  it("awards 0 points and records errors for a fully reversed ranking (3+ players)", () => {
    let state = start(["Lucas", "Emma", "Thomas", "Adele"]);
    state = playThroughToRanking(state);
    const real = [...state.round!.proposedOrder!].sort(
      (a, b) => state.round!.answers[a].number - state.round!.answers[b].number
    );
    const reversed = [...real].reverse();
    state = zeroToCentReducer(state, { type: "SET_PROPOSED_ORDER", order: reversed });
    state = zeroToCentReducer(state, { type: "CONFIRM_RANKING" });

    expect(state.round?.result?.perfect).toBe(false);
    expect(state.round?.result?.pointsAwarded).toBe(0);
    expect(state.round?.result?.errors.length).toBeGreaterThan(0);
  });
});

describe("zeroToCentReducer: round progression", () => {
  it("moves to a fresh REVEAL_NUMBER round after ROUND_SUMMARY when rounds remain", () => {
    let state = start(["Lucas", "Emma", "Thomas"]); // CONFIG.totalRounds = 2
    state = playThroughToRanking(state);
    state = zeroToCentReducer(state, {
      type: "SET_PROPOSED_ORDER",
      order: state.round!.proposedOrder!,
    });
    state = zeroToCentReducer(state, { type: "CONFIRM_RANKING" });
    state = zeroToCentReducer(state, { type: "CONTINUE_AFTER_REVEAL" });
    expect(state.phase).toBe("ROUND_SUMMARY");
    expect(state.history).toHaveLength(1);

    state = zeroToCentReducer(state, { type: "NEXT_ROUND" });
    expect(state.phase).toBe("REVEAL_NUMBER");
    expect(state.round?.round).toBe(2);
  });

  it("moves to FINAL_SCORE after the configured number of rounds", () => {
    let state = start(["Lucas", "Emma", "Thomas"]); // 2 rounds configured

    for (let round = 0; round < 2; round++) {
      state = playThroughToRanking(state);
      state = zeroToCentReducer(state, {
        type: "SET_PROPOSED_ORDER",
        order: state.round!.proposedOrder!,
      });
      state = zeroToCentReducer(state, { type: "CONFIRM_RANKING" });
      state = zeroToCentReducer(state, { type: "CONTINUE_AFTER_REVEAL" });
      state = zeroToCentReducer(state, { type: "NEXT_ROUND" });
    }

    expect(state.phase).toBe("FINAL_SCORE");
    expect(state.history).toHaveLength(2);
  });
});

describe("zeroToCentReducer: restart", () => {
  it("resets everything back to initialState", () => {
    let state = start(["Lucas", "Emma", "Thomas"]);
    state = zeroToCentReducer(state, { type: "RESTART" });
    expect(state).toEqual(initialState);
  });
});
