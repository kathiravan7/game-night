"use client";
import { useState } from "react";
import type { PublicGameState } from "@/lib/types";
import { Timer } from "@/components/Timer";
import { PlayerAvatar } from "@/components/PlayerAvatar";

export function VotingView({
  state,
  playerId,
  onVote,
  error,
}: {
  state: PublicGameState;
  playerId: string | null;
  onVote: (targetId: string) => Promise<boolean | undefined>;
  error: string | null;
}) {
  const [votedFor, setVotedFor] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const me = state.players.find((p) => p.id === playerId);
  const alreadyVoted = votedFor !== null || me?.hasVoted;
  const alive = state.players.filter((p) => p.isAlive);
  const votesIn = alive.filter((p) => p.hasVoted).length;

  async function handleVote(targetId: string) {
    if (alreadyVoted || !me?.isAlive) return;
    setSubmitting(true);
    const ok = await onVote(targetId);
    setSubmitting(false);
    if (ok) setVotedFor(targetId);
  }

  return (
    <main className="screen">
      <h1 className="mb-1 text-xl font-bold">Vote</h1>
      <p className="mb-4 text-sm text-muted">
        Qui est l&apos;Undercover selon toi ? {votesIn}/{alive.length} ont voté.
      </p>

      <Timer phaseEndsAt={state.phaseEndsAt} totalSeconds={state.config.votingSeconds} />

      {error && (
        <p className="my-3 rounded-xl bg-danger/15 px-4 py-3 text-sm text-danger">{error}</p>
      )}

      <div className="my-5 space-y-2">
        {alive.map((p) => {
          const isMe = p.id === playerId;
          const isChosen = votedFor === p.id;
          return (
            <button
              key={p.id}
              disabled={isMe || alreadyVoted || !me?.isAlive || submitting}
              onClick={() => handleVote(p.id)}
              className={`card !p-3 flex w-full items-center gap-3 text-left transition-colors disabled:opacity-100 ${
                isChosen ? "border-primary bg-primary/10" : ""
              } ${isMe ? "opacity-50" : "active:bg-surface-2"}`}
            >
              <PlayerAvatar name={p.displayName} size="sm" />
              <span className="flex-1 font-medium">
                {p.displayName} {isMe && <span className="text-xs text-muted">(toi)</span>}
              </span>
              {isChosen && <span className="text-primary">✓</span>}
              {p.hasVoted && !isChosen && <span className="text-xs text-muted">a voté</span>}
            </button>
          );
        })}
      </div>

      {!me?.isAlive && <p className="text-center text-muted">Tu es éliminé, tu ne peux plus voter.</p>}
      {me?.isAlive && alreadyVoted && (
        <p className="text-center text-muted">Vote envoyé. En attente des autres joueurs...</p>
      )}
    </main>
  );
}
