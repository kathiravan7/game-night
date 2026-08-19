"use client";
import type { ZeroToCentPlayer } from "@/lib/zeroToCent/types";

export function RoundSummaryScreen({
  players,
  roundNumber,
  totalRounds,
  isLastRound,
  onNext,
}: {
  players: ZeroToCentPlayer[];
  roundNumber: number;
  totalRounds: number;
  isLastRound: boolean;
  onNext: () => void;
}) {
  const sorted = [...players].sort((a, b) => b.totalScore - a.totalScore);

  return (
    <main className="screen items-center justify-center text-center">
      <p className="text-sm font-semibold tracking-widest text-muted">
        MANCHE {roundNumber}/{totalRounds} TERMINÉE
      </p>
      <h1 className="animate-pop-in mt-2 text-2xl font-black">Classement général</h1>

      <div className="mt-6 w-full space-y-2">
        {sorted.map((p, i) => (
          <div key={p.id} className="card !p-3 flex items-center gap-3">
            <span className="w-6 text-center font-black text-muted">{i + 1}</span>
            <span className="flex-1 text-left font-medium">{p.name}</span>
            <span className="font-black">{p.totalScore} pts</span>
          </div>
        ))}
      </div>

      <button onClick={onNext} className="btn-primary mt-8 w-full text-lg">
        {isLastRound ? "Voir le score final 🏆" : "Manche suivante ➜"}
      </button>
    </main>
  );
}
