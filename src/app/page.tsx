import Link from "next/link";

interface GameCard {
  href: string;
  emoji: string;
  name: string;
  tagline: string;
  accent: string;
  available: boolean;
}

const GAMES: GameCard[] = [
  {
    href: "/games/undercover",
    emoji: "🕵️",
    name: "UNDERCOVER",
    tagline: "Jeu de bluff en temps réel — trouvez qui a un mot différent.",
    accent: "from-violet-600 to-fuchsia-600",
    available: true,
  },
  {
    href: "/games/0-100",
    emoji: "🔢",
    name: "0 → 100",
    tagline: "Jeu de classement secret — devinez l'ordre à partir d'un seul mot.",
    accent: "from-amber-500 to-rose-600",
    available: true,
  },
];

export default function GameHubPage() {
  return (
    <main className="screen items-center">
      <div className="w-full pt-10 text-center">
        <h1 className="text-3xl font-black tracking-tight">🎮 GAME NIGHT</h1>
        <p className="mt-2 text-muted">Choisissez votre jeu</p>
      </div>

      <div className="mt-8 w-full space-y-4">
        {GAMES.map((game) => (
          <Link
            key={game.href}
            href={game.href}
            className="card animate-pop-in flex items-center gap-4 !p-5 transition-transform active:scale-[0.98]"
          >
            <div
              className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br ${game.accent} text-3xl shadow-lg`}
            >
              {game.emoji}
            </div>
            <div className="flex-1">
              <div className="text-lg font-black tracking-tight">{game.name}</div>
              <p className="mt-0.5 text-sm text-muted">{game.tagline}</p>
            </div>
            <div className="btn-primary !px-4 !py-2 !text-sm">Jouer</div>
          </Link>
        ))}
      </div>

      <p className="pt-10 text-center text-xs text-muted">
        D&apos;autres jeux arriveront bientôt.
      </p>
    </main>
  );
}
