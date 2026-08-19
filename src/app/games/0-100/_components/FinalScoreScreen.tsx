"use client";
import Link from "next/link";
import type { ZeroToCentPlayer } from "@/lib/zeroToCent/types";

const MEDALS = ["🥇", "🥈", "🥉"];

export function FinalScoreScreen({
  players,
  onRestart,
}: {
  players: ZeroToCentPlayer[];
  onRestart: () => void;
}) {
  const sorted = [...players].sort((a, b) => b.totalScore - a.totalScore);
  const topScore = sorted[0]?.totalScore ?? 0;
  const leaders = sorted.filter((p) => p.totalScore === topScore);

  // Every round awards the same points to the whole table (it's a
  // cooperative ranking, not a race), so an all-tied finish is the common
  // case, not an edge case — the headline needs to read naturally either way.
  let headline: string;
  if (leaders.length === players.length) {
    headline = `Vous terminez tous à égalité avec ${topScore} points !`;
  } else if (leaders.length === 1) {
    headline = `${leaders[0].name} remporte la partie !`;
  } else {
    headline = `${leaders.map((p) => p.name).join(" et ")} sont à égalité en tête !`;
  }

  return (
    <main className="screen items-center justify-center text-center">
      <p className="text-5xl">🏆</p>
      <h1 className="animate-pop-in mt-3 text-2xl font-black">SCORE FINAL</h1>
      <p className="mt-2 text-muted">{headline}</p>

      <div className="mt-6 w-full space-y-2">
        {sorted.map((p, i) => (
          <div key={p.id} className="card !p-3 flex items-center gap-3">
            <span className="w-7 text-center text-lg">{MEDALS[i] ?? i + 1}</span>
            <span className="flex-1 text-left font-medium">{p.name}</span>
            <span className="font-black">{p.totalScore} pts</span>
          </div>
        ))}
      </div>

      <div className="mt-8 w-full space-y-2">
        <button onClick={onRestart} className="btn-primary w-full text-lg">
          Rejouer
        </button>
        <Link href="/" className="btn-secondary w-full">
          Retour à l&apos;accueil
        </Link>
      </div>
    </main>
  );
}
