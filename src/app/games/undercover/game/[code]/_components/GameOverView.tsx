"use client";
import Link from "next/link";
import type { PublicGameState } from "@/lib/types";
import { PlayerAvatar } from "@/components/PlayerAvatar";

export function GameOverView({
  state,
  playerId,
  onLeave,
}: {
  state: PublicGameState;
  playerId: string | null;
  onLeave: () => Promise<void>;
}) {
  const winner = state.winner;
  const me = state.players.find((p) => p.id === playerId);
  const myScore = state.finalScores?.find((s) => s.playerId === playerId);
  const sorted = [...(state.finalScores ?? [])].sort((a, b) => b.total - a.total);

  return (
    <main className="screen">
      <div className="animate-pop-in mb-5 text-center">
        <p className="text-5xl">{winner === "CIVIL" ? "🟢🏆" : "🔴🏆"}</p>
        <h1 className="mt-3 text-2xl font-black">
          {winner === "CIVIL" ? "LES CIVILS GAGNENT" : "L'UNDERCOVER GAGNE"}
        </h1>
        {me && (
          <p className="mt-2 text-muted">
            {me.isAlive ? "Tu as survécu jusqu'au bout." : "Tu as été éliminé en cours de partie."}
          </p>
        )}
      </div>

      {myScore && (
        <div className="card mb-5 text-center">
          <p className="text-sm text-muted">Ton score</p>
          <p className="mt-1 text-4xl font-black text-primary">+{myScore.total}</p>
          <div className="mt-3 space-y-1 text-left text-sm">
            {myScore.details.map((d, i) => (
              <div key={i} className="flex justify-between text-muted">
                <span>{d.label}</span>
                <span className="font-medium text-foreground">+{d.points}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mb-6 space-y-2">
        <h2 className="mb-2 font-semibold">Scores de la partie</h2>
        {sorted.map((s, i) => {
          const p = state.players.find((pl) => pl.id === s.playerId);
          if (!p) return null;
          return (
            <div key={s.playerId} className="card !p-3 flex items-center gap-3">
              <span className="w-5 text-center font-bold text-muted">{i + 1}</span>
              <PlayerAvatar name={p.displayName} size="sm" />
              <span className="flex-1 font-medium">{p.displayName}</span>
              <span className="font-bold">{s.total} pts</span>
            </div>
          );
        })}
      </div>

      <div className="space-y-2">
        <button className="btn-primary w-full" onClick={onLeave}>
          Retour à l&apos;accueil
        </button>
        <Link href="/games/undercover/leaderboard" className="btn-secondary w-full">
          Voir le classement
        </Link>
      </div>
    </main>
  );
}
