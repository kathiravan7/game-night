"use client";
import { useState } from "react";
import type { PublicGameState } from "@/lib/types";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import { Timer } from "@/components/Timer";

export function CluesView({
  state,
  playerId,
  onSubmitClue,
  error,
}: {
  state: PublicGameState;
  playerId: string | null;
  onSubmitClue: (text: string) => Promise<boolean | undefined>;
  error: string | null;
}) {
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const currentTurnPlayer = state.players.find((p) => p.id === state.currentTurnPlayerId);
  const isMyTurn = state.currentTurnPlayerId === playerId;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    setSubmitting(true);
    const ok = await onSubmitClue(trimmed);
    setSubmitting(false);
    if (ok) setText("");
  }

  return (
    <main className="screen">
      <h1 className="mb-1 text-xl font-bold">Indices — Manche {state.currentRound}</h1>
      <p className="mb-4 text-sm text-muted">
        Donne un indice qui montre que tu connais ton mot, sans le révéler.
      </p>

      <Timer phaseEndsAt={state.phaseEndsAt} totalSeconds={state.config.clueSeconds} />

      <div className="my-5 space-y-2">
        {state.players
          .filter((p) => p.isAlive)
          .map((p) => {
            const clue = state.clues.find((c) => c.playerId === p.id);
            const isTurn = currentTurnPlayer?.id === p.id;
            return (
              <div
                key={p.id}
                className={`card !p-3 flex items-center gap-3 ${
                  isTurn ? "border-primary" : ""
                }`}
              >
                <PlayerAvatar name={p.displayName} size="sm" />
                <span className="w-20 shrink-0 font-medium">{p.displayName}</span>
                <span className="flex-1 text-right">
                  {clue ? (
                    <span className="font-semibold">
                      {clue.text || <span className="italic text-muted">(passé)</span>}
                    </span>
                  ) : isTurn ? (
                    <span className="text-primary">En train d&apos;écrire...</span>
                  ) : (
                    <span className="text-muted">En attente</span>
                  )}
                </span>
              </div>
            );
          })}
      </div>

      {isMyTurn ? (
        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ton indice..."
            maxLength={100}
            autoFocus
          />
          {error && <p className="rounded-xl bg-danger/15 px-4 py-3 text-sm text-danger">{error}</p>}
          <button type="submit" className="btn-primary w-full" disabled={submitting || !text.trim()}>
            {submitting ? "Envoi..." : "Envoyer"}
          </button>
        </form>
      ) : (
        <p className="text-center text-muted">
          {currentTurnPlayer ? `Au tour de ${currentTurnPlayer.displayName}...` : "En attente..."}
        </p>
      )}
    </main>
  );
}
