"use client";
import type { PublicGameState } from "@/lib/types";
import { Timer } from "@/components/Timer";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { useCountdown } from "@/hooks/useCountdown";

export function DiscussionView({
  state,
  isHost,
  onAdvance,
}: {
  state: PublicGameState;
  isHost: boolean;
  onAdvance: () => Promise<void>;
}) {
  const secondsLeft = useCountdown(state.phaseEndsAt);
  const timeUp = secondsLeft === 0;

  return (
    <main className="screen">
      <h1 className="mb-1 text-xl font-bold">Discussion</h1>
      <p className="mb-4 text-sm text-muted">
        Discutez à voix haute pour démasquer l&apos;Undercover.
      </p>

      <Timer phaseEndsAt={state.phaseEndsAt} totalSeconds={state.config.discussionSeconds} />

      <div className="my-5 space-y-2">
        {state.players
          .filter((p) => p.isAlive)
          .map((p) => {
            const clue = state.clues.find((c) => c.playerId === p.id);
            return (
              <div key={p.id} className="card !p-3 flex items-center gap-3">
                <PlayerAvatar name={p.displayName} size="sm" />
                <span className="w-20 shrink-0 font-medium">{p.displayName}</span>
                <span className="flex-1 text-right font-semibold">
                  {clue?.text || <span className="italic text-muted">(passé)</span>}
                </span>
              </div>
            );
          })}
      </div>

      {isHost && (
        <button className="btn-primary w-full" disabled={!timeUp} onClick={onAdvance}>
          {timeUp ? "Passer au vote" : "En attente de la fin du temps..."}
        </button>
      )}
      {!isHost && <p className="text-center text-muted">L&apos;hôte lancera le vote bientôt.</p>}
    </main>
  );
}
