"use client";
import type { PublicGameState } from "@/lib/types";
import { PlayerAvatar } from "@/components/PlayerAvatar";

export function ResultsView({
  state,
  playerId,
}: {
  state: PublicGameState;
  playerId: string | null;
}) {
  const eliminated = state.players.find((p) => p.id === state.eliminatedPlayerId);
  const results = state.votingResults ?? [];
  const maxVotes = results[0]?.votes ?? 0;

  return (
    <main className="screen">
      <h1 className="mb-5 text-center text-xl font-bold">Résultats</h1>

      <div className="mb-5 space-y-2">
        {results.map((r) => {
          const p = state.players.find((pl) => pl.id === r.targetId);
          if (!p) return null;
          return (
            <div key={r.targetId} className="card !p-3 flex items-center gap-3">
              <PlayerAvatar name={p.displayName} size="sm" />
              <span className="flex-1 font-medium">{p.displayName}</span>
              <div className="h-2 w-24 overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full bg-primary"
                  style={{ width: `${maxVotes ? (r.votes / maxVotes) * 100 : 0}%` }}
                />
              </div>
              <span className="w-16 shrink-0 text-right text-sm text-muted">
                {r.votes} vote{r.votes > 1 ? "s" : ""}
              </span>
            </div>
          );
        })}
      </div>

      <div className="animate-pop-in card text-center">
        {eliminated ? (
          <>
            <p className="text-lg">
              <span className="font-bold">{eliminated.displayName}</span>{" "}
              {eliminated.id === playerId ? "est éliminé... c'est toi !" : "est éliminé !"}
            </p>
            <p className="mt-3 text-sm text-muted">Son rôle était</p>
            <p
              className={`mt-1 text-2xl font-black ${
                state.eliminatedRole === "CIVIL" ? "text-civil" : "text-undercover"
              }`}
            >
              {state.eliminatedRole === "CIVIL" ? "🟢 CIVIL" : "🔴 UNDERCOVER"}
            </p>
          </>
        ) : (
          <p className="text-lg font-semibold">Égalité — personne n&apos;est éliminé cette manche.</p>
        )}
      </div>
    </main>
  );
}
