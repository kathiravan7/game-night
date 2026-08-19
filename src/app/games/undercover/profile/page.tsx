"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useIdentity } from "@/hooks/useIdentity";

function StatTile({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card !p-4 text-center">
      <div className="text-2xl font-black">{value}</div>
      <div className="mt-1 text-xs text-muted">{label}</div>
    </div>
  );
}

export default function ProfilePage() {
  const router = useRouter();
  const { identity, user, loading, logout } = useIdentity();

  if (loading) {
    return (
      <main className="screen items-center justify-center">
        <p className="text-muted">Chargement...</p>
      </main>
    );
  }

  if (identity?.kind !== "user" || !user) {
    return (
      <main className="screen items-center justify-center text-center">
        <div className="animate-pop-in card w-full">
          <p className="text-lg font-semibold">Pas encore de compte</p>
          <p className="mt-2 text-sm text-muted">
            Crée un compte pour sauvegarder tes statistiques et apparaître au classement.
          </p>
          <div className="mt-5 space-y-2">
            <Link href="/games/undercover/register" className="btn-primary w-full">
              Créer un compte
            </Link>
            <Link href="/games/undercover/login" className="btn-secondary w-full">
              J&apos;ai déjà un compte
            </Link>
          </div>
        </div>
        <Link href="/games/undercover" className="mt-6 text-sm text-muted underline">
          Retour à l&apos;accueil
        </Link>
      </main>
    );
  }

  const { stats } = user;
  const winRate = stats.gamesPlayed > 0 ? Math.round((stats.wins / stats.gamesPlayed) * 100) : 0;

  return (
    <main className="screen">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/games/undercover" className="btn-ghost !px-2 !py-2">
          ←
        </Link>
        <h1 className="text-2xl font-bold">Profil</h1>
      </div>

      <div className="animate-pop-in card mb-5 flex items-center gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 text-2xl font-black text-white">
          {user.username[0]?.toUpperCase()}
        </div>
        <div>
          <div className="text-xl font-bold">{user.username}</div>
          <div className="text-sm text-muted">{user.email}</div>
        </div>
      </div>

      <div className="mb-5 grid grid-cols-3 gap-3">
        <StatTile label="Score total" value={stats.totalScore.toLocaleString("fr-FR")} />
        <StatTile label="Parties" value={stats.gamesPlayed} />
        <StatTile label="Taux de victoire" value={`${winRate}%`} />
        <StatTile label="Victoires" value={stats.wins} />
        <StatTile label="Défaites" value={stats.losses} />
        <StatTile label="Éliminés" value={stats.playersEliminated} />
      </div>

      <div className="card mb-5 space-y-3">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm">
            <span className="badge bg-civil/20 text-civil">🟢 Civil</span>
          </span>
          <span className="font-semibold">{stats.civilWins} victoires</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm">
            <span className="badge bg-undercover/20 text-undercover">🔴 Undercover</span>
          </span>
          <span className="font-semibold">{stats.undercoverWins} victoires</span>
        </div>
      </div>

      <button
        className="btn-secondary w-full"
        onClick={async () => {
          await logout();
          router.push("/games/undercover");
        }}
      >
        Se déconnecter
      </button>
    </main>
  );
}
