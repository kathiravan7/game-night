"use client";
import type { RoundResult, ZeroToCentPlayer, RoundAnswer } from "@/lib/zeroToCent/types";

export function RevealResultScreen({
  result,
  players,
  answers,
  onContinue,
}: {
  result: RoundResult;
  players: ZeroToCentPlayer[];
  answers: Record<string, RoundAnswer>;
  onContinue: () => void;
}) {
  const playerName = (id: string) => players.find((p) => p.id === id)?.name ?? "?";

  // realOrder is ascending (lowest -> highest); the reveal reads better as a
  // leaderboard with the highest number on top, so it's flipped just for
  // display. Correctness is evaluated against the original ascending index,
  // which is what the group was actually asked to reconstruct.
  const rows = result.realOrder
    .map((playerId, i) => ({
      playerId,
      number: answers[playerId]?.number ?? 0,
      word: answers[playerId]?.word ?? "",
      correct: result.proposedOrder[i] === playerId,
    }))
    .reverse();

  return (
    <main className="screen">
      <h1 className="mb-1 text-center text-xl font-bold">🏆 Classement réel</h1>
      <p className="mb-6 text-center text-sm text-muted">{result.theme}</p>

      <div className="mb-6 space-y-2">
        {rows.map((row, i) => (
          <div
            key={row.playerId}
            style={{ animationDelay: `${i * 150}ms` }}
            className={`animate-pop-in card !p-3 flex items-center gap-3 border-2 ${
              row.correct ? "border-civil" : "border-danger"
            }`}
          >
            <span className="w-6 shrink-0 text-center font-black text-muted">{i + 1}</span>
            <div className="flex-1">
              <div className="text-xs text-muted">{playerName(row.playerId)}</div>
              <div className="text-base font-bold">{row.word}</div>
            </div>
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-500 to-rose-600 text-sm font-black text-white">
              {row.number}
            </div>
            <span>{row.correct ? "✅" : "❌"}</span>
          </div>
        ))}
      </div>

      <div className="card mb-6 text-center">
        {result.perfect ? (
          <>
            <p className="text-3xl">🎯</p>
            <p className="mt-1 text-lg font-black">PARFAIT !</p>
            <p className="mt-1 text-sm text-muted">Vous avez parfaitement reconstitué l&apos;échelle !</p>
          </>
        ) : (
          <>
            <p className="text-3xl">❌</p>
            <p className="mt-1 text-lg font-black">Pas tout à fait !</p>
            <p className="mt-1 text-sm text-muted">
              {result.proposedOrder.length - result.correctCount} joueur(s) mal positionné(s)
            </p>
            <p className="mt-2 font-semibold">
              Score : {result.correctCount}/{result.proposedOrder.length} bonnes positions
            </p>
            {result.errors.length > 0 && (
              <ul className="mt-3 space-y-1 text-sm text-danger">
                {result.errors.map((err, i) => (
                  <li key={i}>
                    ❌ {playerName(err.aPlayerId)} et {playerName(err.bPlayerId)} ont été inversés.
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        <p className="mt-4 text-sm text-muted">
          Points gagnés cette manche : <strong className="text-foreground">+{result.pointsAwarded}</strong>
        </p>
      </div>

      <button onClick={onContinue} className="btn-primary w-full text-lg">
        Continuer
      </button>
    </main>
  );
}
