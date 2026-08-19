"use client";
import { useEffect, useState } from "react";
import Link from "next/link";

interface Row {
  rank: number;
  username: string;
  totalScore: number;
  wins: number;
  gamesPlayed: number;
  winRate: number;
}

const MEDALS = ["🥇", "🥈", "🥉"];

export default function LeaderboardPage() {
  const [rows, setRows] = useState<Row[] | null>(null);

  useEffect(() => {
    fetch("/api/leaderboard")
      .then((r) => r.json())
      .then((data) => setRows(data.leaderboard));
  }, []);

  return (
    <main className="screen">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/games/undercover" className="btn-ghost !px-2 !py-2">
          ←
        </Link>
        <h1 className="text-2xl font-bold">🏆 Classement</h1>
      </div>

      {rows === null && <p className="text-center text-muted">Chargement...</p>}
      {rows?.length === 0 && (
        <p className="text-center text-muted">
          Personne au classement pour l&apos;instant. Sois le premier à jouer !
        </p>
      )}

      <div className="space-y-2">
        {rows?.map((row) => (
          <div key={row.rank} className="card !p-4 flex items-center gap-4 animate-pop-in">
            <div className="w-8 text-center text-lg font-black text-muted">
              {MEDALS[row.rank - 1] ?? row.rank}
            </div>
            <div className="flex-1">
              <div className="font-semibold">{row.username}</div>
              <div className="text-xs text-muted">
                {row.gamesPlayed} partie{row.gamesPlayed > 1 ? "s" : ""} · {row.winRate}% de victoires
              </div>
            </div>
            <div className="text-right">
              <div className="font-black">{row.totalScore.toLocaleString("fr-FR")}</div>
              <div className="text-xs text-muted">pts</div>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
