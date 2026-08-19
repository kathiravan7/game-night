// Points awarded to the whole table for a round, based on how many players
// ended up in the wrong position relative to the real order. Edit this table
// to change the scoring rules — the tiers are checked in order, first match
// wins, and anything past the last tier falls through to DEFAULT_POINTS.
export const RANKING_SCORE_TIERS: { maxErrors: number; points: number }[] = [
  { maxErrors: 0, points: 3 }, // classement parfait
  { maxErrors: 1, points: 2 },
  { maxErrors: 2, points: 1 },
];
export const DEFAULT_POINTS = 0; // 3 erreurs ou plus

export function computeRoundPoints(mismatchedPositions: number): number {
  const tier = RANKING_SCORE_TIERS.find((t) => mismatchedPositions <= t.maxErrors);
  return tier ? tier.points : DEFAULT_POINTS;
}
