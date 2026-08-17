import type { RuntimePlayer, RoundRecord } from "./types";

// Tunable in one place, per spec section 21 ("facilement configurable").
export const SCORE_TABLE = {
  civilWin: 100,
  civilGoodVote: 50, // per round voting for an actual Undercover
  civilSurvivalPerRound: 10,
  undercoverWin: 150,
  undercoverSurvivalPerRound: 15,
  undercoverDeceptionPerRound: 30, // per round with zero votes received
};

export interface ScoreBreakdown {
  playerId: string;
  total: number;
  details: { label: string; points: number }[];
}

export function calculateScore(
  players: RuntimePlayer[],
  roundHistory: RoundRecord[],
  winner: "CIVIL" | "UNDERCOVER"
): ScoreBreakdown[] {
  return players.map((player) => {
    const details: { label: string; points: number }[] = [];
    const role = player.role;

    const roundsSurvived = roundHistory.filter(
      (r) => r.eliminatedPlayerId !== player.id
    ).length;

    if (role === "CIVIL") {
      if (winner === "CIVIL") {
        details.push({ label: "Victoire des Civils", points: SCORE_TABLE.civilWin });
      }
      const goodVotes = roundHistory.filter((r) =>
        r.votes.some((v) => {
          if (v.voterId !== player.id) return false;
          const target = players.find((p) => p.id === v.targetId);
          return target?.role === "UNDERCOVER";
        })
      ).length;
      if (goodVotes > 0) {
        details.push({
          label: `Bon vote (x${goodVotes})`,
          points: goodVotes * SCORE_TABLE.civilGoodVote,
        });
      }
      if (player.isAlive && roundsSurvived > 0) {
        details.push({
          label: `Survie (${roundsSurvived} manche(s))`,
          points: roundsSurvived * SCORE_TABLE.civilSurvivalPerRound,
        });
      }
    } else if (role === "UNDERCOVER") {
      if (winner === "UNDERCOVER") {
        details.push({
          label: "Victoire des Undercover",
          points: SCORE_TABLE.undercoverWin,
        });
      }
      if (roundsSurvived > 0) {
        details.push({
          label: `Survie (${roundsSurvived} manche(s))`,
          points: roundsSurvived * SCORE_TABLE.undercoverSurvivalPerRound,
        });
      }
      const deceptionRounds = roundHistory.filter((r) => {
        const votesReceived = r.votes.filter((v) => v.targetId === player.id).length;
        const wasAliveThatRound = r.eliminatedPlayerId !== player.id;
        return votesReceived === 0 && wasAliveThatRound;
      }).length;
      if (deceptionRounds > 0) {
        details.push({
          label: `Tromperie (x${deceptionRounds})`,
          points: deceptionRounds * SCORE_TABLE.undercoverDeceptionPerRound,
        });
      }
    }

    const total = details.reduce((sum, d) => sum + d.points, 0);
    return { playerId: player.id, total, details };
  });
}
