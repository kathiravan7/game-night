"use client";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useIdentity } from "@/hooks/useIdentity";
import { useGame, getRememberedDisplayName } from "@/hooks/useGame";

function JoinForm() {
  const router = useRouter();
  const params = useSearchParams();
  const { identity, user, playAsGuest } = useIdentity();
  const game = useGame();

  const [code, setCode] = useState(params.get("code")?.toUpperCase() ?? "");
  const [guestName, setGuestName] = useState(() => getRememberedDisplayName());
  const [submitting, setSubmitting] = useState(false);

  const isUser = identity?.kind === "user" && !!user;
  const displayName = isUser ? user!.username : guestName;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = displayName.trim().slice(0, 20);
    const gameCode = code.trim().toUpperCase();
    if (!name || gameCode.length !== 4) return;
    setSubmitting(true);
    try {
      if (identity?.kind !== "user") {
        await playAsGuest(name);
      }
      const ok = await game.joinGame(gameCode, name);
      if (ok) router.push(`/games/undercover/game/${gameCode}`);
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
        <h1 className="text-2xl font-bold">Rejoindre une partie</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className="label" htmlFor="code">
            Code de la partie
          </label>
          <input
            id="code"
            className="input text-center text-3xl font-black tracking-[0.3em] uppercase"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
            placeholder="X7K9"
            maxLength={4}
            autoComplete="off"
            required
          />
        </div>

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
              placeholder="Emma"
              required
            />
          </div>
        )}

        {game.error && (
          <p className="rounded-xl bg-danger/15 px-4 py-3 text-sm text-danger">{game.error}</p>
        )}

        <button
          type="submit"
          className="btn-primary w-full text-lg"
          disabled={submitting || code.length !== 4}
        >
          {submitting ? "Connexion..." : "Rejoindre"}
        </button>
      </form>
    </main>
  );
}

export default function JoinGamePage() {
  return (
    <Suspense fallback={null}>
      <JoinForm />
    </Suspense>
  );
}
