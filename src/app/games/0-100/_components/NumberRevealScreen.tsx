"use client";
import { useState } from "react";
import { HandoffCover } from "./HandoffCover";

export function NumberRevealScreen({
  playerName,
  number,
  progressIndex,
  progressTotal,
  onAck,
}: {
  playerName: string;
  number: number;
  progressIndex: number;
  progressTotal: number;
  onAck: () => void;
}) {
  const [revealed, setRevealed] = useState(false);

  if (!revealed) {
    return (
      <HandoffCover
        playerName={playerName}
        subtitle={`Joueur ${progressIndex + 1}/${progressTotal} — tu vas découvrir ton nombre secret.`}
        onReveal={() => setRevealed(true)}
      />
    );
  }

  return (
    <main className="screen items-center justify-center text-center">
      <p className="text-sm font-semibold tracking-widest text-muted">🔒 TON NOMBRE SECRET</p>
      <div className="animate-pop-in mt-4 flex h-40 w-40 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-rose-600 text-6xl font-black text-white shadow-2xl">
        {number}
      </div>
      <p className="mt-6 max-w-xs text-muted">
        Retiens bien ce nombre : c&apos;est ta position secrète sur l&apos;échelle de 0 à 100. Tu
        devras bientôt trouver un mot qui lui correspond.
      </p>
      <button onClick={onAck} className="btn-primary mt-8 w-full max-w-xs text-lg">
        J&apos;ai mémorisé mon nombre
      </button>
    </main>
  );
}
