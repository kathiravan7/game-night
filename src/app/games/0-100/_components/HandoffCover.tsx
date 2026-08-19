"use client";

// Shown before anything sensitive (a secret number, an answer input) so that
// whoever is currently holding the phone gets a clear beat to hand it off
// before the next player's private information appears.
export function HandoffCover({
  playerName,
  subtitle,
  onReveal,
  accent = "from-amber-500 to-rose-600",
}: {
  playerName: string;
  subtitle: string;
  onReveal: () => void;
  accent?: string;
}) {
  return (
    <main className="screen items-center justify-center text-center">
      <p className="text-sm font-semibold tracking-widest text-muted">PASSE LE TÉLÉPHONE À</p>
      <h2 className="animate-pop-in mt-3 text-4xl font-black">{playerName}</h2>
      <p className="mt-2 text-muted">{subtitle}</p>
      <button
        onClick={onReveal}
        className={`animate-pulse-ring mt-8 flex h-32 w-32 items-center justify-center rounded-full bg-gradient-to-br ${accent} text-base font-bold text-white shadow-2xl`}
      >
        C&apos;est à moi
      </button>
    </main>
  );
}
