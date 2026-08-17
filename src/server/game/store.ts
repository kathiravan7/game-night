import type { RuntimeGame } from "./types";

// Single-process, in-memory authority for all currently-active games. This
// is intentionally not distributed: the architecture runs one Node process
// (see server.ts), which is sufficient for the expected scale and keeps the
// realtime logic simple. Scaling beyond one instance would mean moving this
// to Redis (or similar) and is called out in the README as a known limit.
const gamesByCode = new Map<string, RuntimeGame>();

export function putGame(game: RuntimeGame): void {
  gamesByCode.set(game.code, game);
}

export function getGameByCode(code: string): RuntimeGame | undefined {
  return gamesByCode.get(code.toUpperCase());
}

export function deleteGame(code: string): void {
  const game = gamesByCode.get(code);
  if (game?.phaseTimer) clearTimeout(game.phaseTimer);
  gamesByCode.delete(code);
}

export function allGames(): RuntimeGame[] {
  return Array.from(gamesByCode.values());
}
