"use client";
import Link from "next/link";
import { useIdentity } from "@/hooks/useIdentity";

export default function UndercoverHomePage() {
  const { identity, user, loading } = useIdentity();

  return (
    <main className="screen items-center justify-between">
      <div className="w-full pt-10 text-center">
        <Link href="/" className="text-sm text-muted underline">
          ← Tous les jeux
        </Link>
        <div className="animate-pop-in mx-auto mt-4 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-4xl shadow-lg shadow-purple-900/50">
          🕵️
        </div>
        <h1 className="mt-5 text-4xl font-black tracking-tight">UNDERCOVER</h1>
        <p className="mt-2 text-muted">
          Trouvez qui bluffe. Un jeu de mots secrets entre amis, en temps réel.
        </p>
      </div>

      <div className="w-full space-y-3">
        <Link href="/games/undercover/create" className="btn-primary w-full text-lg">
          🎮 Créer une partie
        </Link>
        <Link href="/games/undercover/join" className="btn-secondary w-full text-lg">
          🔑 Rejoindre une partie
        </Link>

        <div className="flex gap-3 pt-2">
          <Link href="/games/undercover/leaderboard" className="btn-secondary flex-1">
            🏆 Classement
          </Link>
          {!loading && (identity?.kind === "user" ? (
            <Link href="/games/undercover/profile" className="btn-secondary flex-1">
              👤 {user?.username ?? "Profil"}
            </Link>
          ) : (
            <Link href="/games/undercover/login" className="btn-secondary flex-1">
              👤 Connexion
            </Link>
          ))}
        </div>
      </div>

      <p className="pt-8 text-center text-xs text-muted">
        Jouable directement depuis le navigateur, sur téléphone comme sur ordinateur.
      </p>
    </main>
  );
}
