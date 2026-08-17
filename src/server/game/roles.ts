import type { RuntimePlayer } from "./types";

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Mutates the given players in place: shuffles who's Undercover, assigns the
// matching secret word to each. Called once per game, server-side only, when
// the host starts the game.
export function assignRoles(
  players: RuntimePlayer[],
  undercoverCount: number,
  civilWord: string,
  undercoverWord: string
): void {
  const shuffled = shuffle(players);
  const undercoverIds = new Set(shuffled.slice(0, undercoverCount).map((p) => p.id));

  for (const player of players) {
    if (undercoverIds.has(player.id)) {
      player.role = "UNDERCOVER";
      player.word = undercoverWord;
    } else {
      player.role = "CIVIL";
      player.word = civilWord;
    }
  }
}
