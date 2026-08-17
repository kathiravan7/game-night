import type { RuntimePlayer } from "./types";

// Civils win once every Undercover has been eliminated. Undercover win once
// they are numerous enough among survivors to control the vote (i.e. they
// equal or outnumber the remaining Civils) — from that point on Civils can
// no longer out-vote them, so the game is decided.
export function checkVictory(players: RuntimePlayer[]): "CIVIL" | "UNDERCOVER" | null {
  const alive = players.filter((p) => p.isAlive);
  const aliveUndercover = alive.filter((p) => p.role === "UNDERCOVER").length;
  const aliveCivil = alive.filter((p) => p.role === "CIVIL").length;

  if (aliveUndercover === 0) return "CIVIL";
  if (aliveUndercover >= aliveCivil) return "UNDERCOVER";
  return null;
}
