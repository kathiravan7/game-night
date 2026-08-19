"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useIdentity } from "@/hooks/useIdentity";
import { useGame, getRememberedDisplayName } from "@/hooks/useGame";

const CATEGORIES = [
  "random",
  "Nature",
  "Animaux",
  "Cuisine",
  "Sport",
  "Métiers",
  "Voyage",
  "Technologie",
  "Objets",
  "Divertissement",
  "École",
  "Espace",
];

export default function CreateGamePage() {
  const router = useRouter();
  const { identity, user, playAsGuest } = useIdentity();
  const game = useGame();

  const [guestName, setGuestName] = useState(() => getRememberedDisplayName());
  const [maxPlayers, setMaxPlayers] = useState(8);
  const [undercoverCount, setUndercoverCount] = useState(1);
  const [difficulty, setDifficulty] = useState("medium");
  const [category, setCategory] = useState("random");
  const [clueSeconds, setClueSeconds] = useState(60);
  const [discussionSeconds, setDiscussionSeconds] = useState(90);
  const [votingSeconds, setVotingSeconds] = useState(45);
  const [submitting, setSubmitting] = useState(false);

  const isUser = identity?.kind === "user" && !!user;
  const displayName = isUser ? user!.username : guestName;

  const maxUndercover = Math.max(1, Math.floor((maxPlayers - 1) / 2));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = displayName.trim().slice(0, 20);
    if (!name) return;
    setSubmitting(true);
    try {
      if (identity?.kind !== "user") {
        await playAsGuest(name);
      }
      const code = await game.createGame(name, {
        maxPlayers,
        undercoverCount: Math.min(undercoverCount, maxUndercover),
        difficulty,
        category,
        clueSeconds,
        discussionSeconds,
        votingSeconds,
      });
      if (code) router.push(`/games/undercover/game/${code}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="screen">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/games/undercover" className="btn-ghost !px-2 !py-2">
          ←
        </Link>
        <h1 className="text-2xl font-bold">Créer une partie</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {identity?.kind !== "user" && (
          <div>
            <label className="label" htmlFor="displayName">
              Ton pseudo
            </label>
            <input
              id="displayName"
              className="input"
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              maxLength={20}
              placeholder="Lucas"
              required
            />
          </div>
        )}

        <div className="card space-y-4">
          <div>
            <label className="label">Nombre de joueurs max : {maxPlayers}</label>
            <input
              type="range"
              min={3}
              max={10}
              value={maxPlayers}
              onChange={(e) => setMaxPlayers(Number(e.target.value))}
              className="w-full accent-purple-600"
            />
          </div>
          <div>
            <label className="label">
              Nombre d&apos;Undercover : {Math.min(undercoverCount, maxUndercover)}
            </label>
            <input
              type="range"
              min={1}
              max={maxUndercover}
              value={Math.min(undercoverCount, maxUndercover)}
              onChange={(e) => setUndercoverCount(Number(e.target.value))}
              className="w-full accent-purple-600"
            />
          </div>
          <div>
            <label className="label">Difficulté</label>
            <div className="grid grid-cols-3 gap-2">
              {(["easy", "medium", "hard"] as const).map((d) => (
                <button
                  type="button"
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`rounded-xl border px-2 py-2 text-sm font-medium capitalize transition-colors ${
                    difficulty === d
                      ? "border-primary bg-primary/20 text-foreground"
                      : "border-border text-muted"
                  }`}
                >
                  {d === "easy" ? "Facile" : d === "medium" ? "Moyen" : "Difficile"}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="category">
              Catégorie
            </label>
            <select
              id="category"
              className="input"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c === "random" ? "Aléatoire" : c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <details className="card">
          <summary className="cursor-pointer select-none font-medium text-muted">
            Durées des manches
          </summary>
          <div className="mt-4 space-y-4">
            <div>
              <label className="label">Indices : {clueSeconds}s</label>
              <input
                type="range"
                min={15}
                max={120}
                step={5}
                value={clueSeconds}
                onChange={(e) => setClueSeconds(Number(e.target.value))}
                className="w-full accent-purple-600"
              />
            </div>
            <div>
              <label className="label">Discussion : {discussionSeconds}s</label>
              <input
                type="range"
                min={30}
                max={180}
                step={10}
                value={discussionSeconds}
                onChange={(e) => setDiscussionSeconds(Number(e.target.value))}
                className="w-full accent-purple-600"
              />
            </div>
            <div>
              <label className="label">Vote : {votingSeconds}s</label>
              <input
                type="range"
                min={15}
                max={90}
                step={5}
                value={votingSeconds}
                onChange={(e) => setVotingSeconds(Number(e.target.value))}
                className="w-full accent-purple-600"
              />
            </div>
          </div>
        </details>

        {game.error && (
          <p className="rounded-xl bg-danger/15 px-4 py-3 text-sm text-danger">{game.error}</p>
        )}

        <button type="submit" className="btn-primary w-full text-lg" disabled={submitting}>
          {submitting ? "Création..." : "Créer la partie"}
        </button>
      </form>
    </main>
  );
}
