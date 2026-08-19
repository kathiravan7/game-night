import type { RankingError, RoundAnswer } from "./types";

export interface RankingComparison {
  realOrder: string[];
  correctCount: number;
  perfect: boolean;
  errors: RankingError[];
}

// Compares the group's proposed order (lowest -> highest) against the real
// order derived from the secret numbers. Numbers are always distinct (see
// numbers.ts), so there is exactly one correct total order — but the
// comparator still breaks ties deterministically (stable sort) in case that
// invariant is ever relaxed later.
export function compareRankings(
  proposedOrder: string[],
  answers: Record<string, RoundAnswer>
): RankingComparison {
  const realOrder = [...proposedOrder].sort(
    (a, b) => answers[a].number - answers[b].number
  );

  let correctCount = 0;
  for (let i = 0; i < proposedOrder.length; i++) {
    if (proposedOrder[i] === realOrder[i]) correctCount++;
  }

  // Report every adjacent pair in the proposed order whose relative order
  // contradicts their real numbers — this reads naturally as "A et B ont
  // été inversés" and, unlike a single mismatched-position count, points
  // directly at the swaps that caused the mistake.
  const errors: RankingError[] = [];
  for (let i = 0; i < proposedOrder.length - 1; i++) {
    const a = proposedOrder[i];
    const b = proposedOrder[i + 1];
    if (answers[a].number > answers[b].number) {
      errors.push({ aPlayerId: a, bPlayerId: b });
    }
  }

  return {
    realOrder,
    correctCount,
    perfect: correctCount === proposedOrder.length,
    errors,
  };
}
