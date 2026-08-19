"use client";
import { useState } from "react";
import { THEMES } from "@/lib/zeroToCent/themes";
import { MIN_PLAYERS, MAX_PLAYERS } from "@/lib/zeroToCent/engine";
import type { ZeroToCentConfig, ThemeMode } from "@/lib/zeroToCent/types";

export function SetupScreen({
  onStart,
}: {
  onStart: (playerNames: string[], config: ZeroToCentConfig) => void;
}) {
  const [names, setNames] = useState<string[]>(["", "", ""]);
  const [totalRounds, setTotalRounds] = useState(3);
  const [themeMode, setThemeMode] = useState<ThemeMode>("random");
  const [fixedThemeId, setFixedThemeId] = useState(THEMES[0].id);
  const [customTheme, setCustomTheme] = useState("");

  const validNames = names.map((n) => n.trim()).filter(Boolean);
  const canStart =
    validNames.length >= MIN_PLAYERS &&
    new Set(validNames.map((n) => n.toLowerCase())).size === validNames.length &&
    (themeMode !== "custom" || customTheme.trim().length > 0);

  function updateName(index: number, value: string) {
    setNames((prev) => prev.map((n, i) => (i === index ? value : n)));
  }

  function addPlayer() {
    if (names.length >= MAX_PLAYERS) return;
    setNames((prev) => [...prev, ""]);
  }

  function removePlayer(index: number) {
    if (names.length <= MIN_PLAYERS) return;
    setNames((prev) => prev.filter((_, i) => i !== index));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canStart) return;
    onStart(validNames, { totalRounds, themeMode, fixedThemeId, customTheme });
  }

  return (
    <main className="screen">
      <div className="mb-6 text-center">
        <div className="animate-pop-in mx-auto flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-500 to-rose-600 text-3xl shadow-lg">
          🔢
        </div>
        <h1 className="mt-4 text-2xl font-black tracking-tight">0 → 100</h1>
        <p className="mt-1 text-sm text-muted">
          Reconstituez le classement secret à partir d&apos;un seul mot.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="card space-y-3">
          <div className="flex items-center justify-between">
            <span className="label !mb-0">
              Joueurs ({validNames.length}/{MAX_PLAYERS})
            </span>
          </div>
          {names.map((name, i) => (
            <div key={i} className="flex items-center gap-2">
              <input
                className="input"
                value={name}
                onChange={(e) => updateName(i, e.target.value)}
                placeholder={`Joueur ${i + 1}`}
                maxLength={20}
              />
              {names.length > MIN_PLAYERS && (
                <button
                  type="button"
                  onClick={() => removePlayer(i)}
                  className="btn-ghost !px-3 !py-3 text-danger"
                  aria-label={`Retirer le joueur ${i + 1}`}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
          {names.length < MAX_PLAYERS && (
            <button type="button" onClick={addPlayer} className="btn-secondary w-full">
              + Ajouter un joueur
            </button>
          )}
        </div>

        <div className="card space-y-4">
          <div>
            <label className="label">Nombre de manches : {totalRounds}</label>
            <input
              type="range"
              min={1}
              max={10}
              value={totalRounds}
              onChange={(e) => setTotalRounds(Number(e.target.value))}
              className="w-full accent-rose-600"
            />
          </div>

          <div>
            <label className="label">Thème</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  ["random", "Aléatoire"],
                  ["fixed", "Choisir"],
                  ["custom", "Personnalisé"],
                ] as const
              ).map(([mode, label]) => (
                <button
                  type="button"
                  key={mode}
                  onClick={() => setThemeMode(mode)}
                  className={`rounded-xl border px-2 py-2 text-sm font-medium transition-colors ${
                    themeMode === mode
                      ? "border-primary bg-primary/20 text-foreground"
                      : "border-border text-muted"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {themeMode === "fixed" && (
            <select
              className="input"
              value={fixedThemeId}
              onChange={(e) => setFixedThemeId(e.target.value)}
            >
              {THEMES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          )}

          {themeMode === "custom" && (
            <input
              className="input"
              value={customTheme}
              onChange={(e) => setCustomTheme(e.target.value)}
              placeholder="Ex : Les plus grands cuisiniers du monde"
              maxLength={80}
            />
          )}
        </div>

        {validNames.length > 0 &&
          new Set(validNames.map((n) => n.toLowerCase())).size !== validNames.length && (
            <p className="rounded-xl bg-danger/15 px-4 py-3 text-sm text-danger">
              Deux joueurs ne peuvent pas avoir le même pseudo.
            </p>
          )}

        <button type="submit" className="btn-primary w-full text-lg" disabled={!canStart}>
          {validNames.length < MIN_PLAYERS
            ? `Encore ${MIN_PLAYERS - validNames.length} joueur(s) minimum`
            : "Commencer la partie"}
        </button>
      </form>
    </main>
  );
}
