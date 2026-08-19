"use client";
import { useState } from "react";
import { QrCode } from "@/components/QrCode";
import { PlayerAvatar } from "@/components/PlayerAvatar";
import type { PublicGameState, GameConfig } from "@/lib/types";

export function LobbyView({
  state,
  isHost,
  onUpdateConfig,
  onStart,
  onLeave,
  error,
}: {
  state: PublicGameState;
  isHost: boolean;
  onUpdateConfig: (config: Partial<GameConfig>) => Promise<void>;
  onStart: () => Promise<boolean | undefined>;
  onLeave: () => Promise<void>;
  error: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const [starting, setStarting] = useState(false);
  const [joinUrl] = useState(() =>
    typeof window !== "undefined" ? `${window.location.origin}/games/undercover/join?code=${state.code}` : ""
  );

  const canStart = state.players.length >= 3 && state.players.length <= state.config.maxPlayers;

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(state.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard unavailable — no-op, code is visible on screen anyway
    }
  }

  return (
    <main className="screen">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-xl font-bold">UNDERCOVER</h1>
        <button onClick={onLeave} className="text-sm text-muted underline">
          Quitter
        </button>
      </div>

      <div className="animate-pop-in card mb-5 text-center">
        <p className="text-sm text-muted">Code de la partie</p>
        <button
          onClick={copyCode}
          className="mt-1 font-mono text-5xl font-black tracking-[0.2em] text-foreground"
        >
          {state.code}
        </button>
        <p className="mt-1 text-xs text-muted">{copied ? "Copié !" : "Touche pour copier"}</p>

        {joinUrl && (
          <div className="mt-4 flex justify-center">
            <QrCode value={joinUrl} />
          </div>
        )}
        <p className="mt-2 text-xs text-muted">Scanne pour rejoindre</p>
      </div>

      <div className="mb-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="font-semibold">Joueurs</h2>
          <span className="text-sm text-muted">
            {state.players.length}/{state.config.maxPlayers}
          </span>
        </div>
        <div className="space-y-2">
          {state.players.map((p) => (
            <div key={p.id} className="card !p-3 flex items-center gap-3">
              <PlayerAvatar name={p.displayName} size="sm" dimmed={!p.isConnected} />
              <span className="flex-1 font-medium">{p.displayName}</span>
              {p.isHost && <span className="badge bg-primary/20 text-primary">👑 Hôte</span>}
              {!p.isConnected && <span className="badge bg-surface-2 text-muted">Déconnecté</span>}
            </div>
          ))}
        </div>
      </div>

      {isHost && (
        <details className="card mb-5">
          <summary className="cursor-pointer select-none font-medium text-muted">Paramètres</summary>
          <div className="mt-4 space-y-4">
            <div>
              <label className="label">Joueurs max : {state.config.maxPlayers}</label>
              <input
                type="range"
                min={3}
                max={10}
                value={state.config.maxPlayers}
                onChange={(e) => onUpdateConfig({ maxPlayers: Number(e.target.value) })}
                className="w-full accent-purple-600"
              />
            </div>
            <div>
              <label className="label">Undercover : {state.config.undercoverCount}</label>
              <input
                type="range"
                min={1}
                max={Math.max(1, Math.floor((state.config.maxPlayers - 1) / 2))}
                value={state.config.undercoverCount}
                onChange={(e) => onUpdateConfig({ undercoverCount: Number(e.target.value) })}
                className="w-full accent-purple-600"
              />
            </div>
          </div>
        </details>
      )}

      {error && <p className="mb-3 rounded-xl bg-danger/15 px-4 py-3 text-sm text-danger">{error}</p>}

      {isHost ? (
        <button
          className="btn-primary w-full text-lg"
          disabled={!canStart || starting}
          onClick={async () => {
            setStarting(true);
            await onStart();
            setStarting(false);
          }}
        >
          {starting ? "Lancement..." : canStart ? "Lancer la partie" : "En attente de joueurs (min. 3)"}
        </button>
      ) : (
        <p className="text-center text-muted">En attente que l&apos;hôte lance la partie...</p>
      )}
    </main>
  );
}
