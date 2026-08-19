"use client";
import { useState } from "react";
import { HandoffCover } from "./HandoffCover";

export function AnswerScreen({
  playerName,
  number,
  theme,
  progressIndex,
  progressTotal,
  onSubmit,
}: {
  playerName: string;
  number: number;
  theme: string;
  progressIndex: number;
  progressTotal: number;
  onSubmit: (word: string) => void;
}) {
  const [revealed, setRevealed] = useState(false);
  const [word, setWord] = useState("");

  if (!revealed) {
    return (
      <HandoffCover
        playerName={playerName}
        subtitle={`Joueur ${progressIndex + 1}/${progressTotal} — à toi de répondre.`}
        onReveal={() => setRevealed(true)}
      />
    );
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = word.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
  }

  return (
    <main className="screen">
      <div className="mb-6 text-center">
        <p className="text-sm font-semibold tracking-widest text-muted">THÈME</p>
        <h1 className="mt-1 text-xl font-bold">{theme}</h1>
      </div>

      <div className="card mb-6 text-center">
        <p className="text-sm text-muted">Ton nombre</p>
        <p className="mt-1 text-5xl font-black text-rose-500">{number}</p>
        <div className="mt-4">
          <div className="flex justify-between text-xs text-muted">
            <span>0</span>
            <span>100</span>
          </div>
          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-surface-2">
            <div
              className="h-2 rounded-full bg-gradient-to-r from-amber-500 to-rose-600"
              style={{ width: `${number}%` }}
            />
          </div>
        </div>
      </div>

      <p className="mb-3 text-center text-muted">
        Trouve un mot lié au thème qui correspond à environ <strong>{number}/100</strong>.
      </p>

      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          className="input text-center text-lg"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          placeholder="Ton mot..."
          maxLength={60}
          autoFocus
        />
        <button type="submit" className="btn-primary w-full text-lg" disabled={!word.trim()}>
          Valider ma réponse
        </button>
      </form>
    </main>
  );
}
