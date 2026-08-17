import type { GameConfig } from "@/lib/types";

export const DEFAULT_CONFIG: GameConfig = {
  maxPlayers: 10,
  undercoverCount: 1,
  difficulty: "medium",
  category: "random",
  clueSeconds: 60,
  discussionSeconds: 90,
  votingSeconds: 45,
};

function clampInt(value: unknown, min: number, max: number, fallback: number): number {
  const n = typeof value === "number" ? Math.round(value) : fallback;
  return Math.min(max, Math.max(min, Number.isFinite(n) ? n : fallback));
}

export function buildConfig(input: Partial<GameConfig> | undefined): GameConfig {
  const base = { ...DEFAULT_CONFIG, ...(input ?? {}) };
  const maxPlayers = clampInt(base.maxPlayers, 3, 10, DEFAULT_CONFIG.maxPlayers);
  const undercoverCount = clampInt(
    base.undercoverCount,
    1,
    Math.max(1, Math.floor((maxPlayers - 1) / 2)),
    DEFAULT_CONFIG.undercoverCount
  );
  const difficulty = ["easy", "medium", "hard"].includes(base.difficulty)
    ? base.difficulty
    : DEFAULT_CONFIG.difficulty;
  const category =
    typeof base.category === "string" && base.category.trim().length > 0
      ? base.category.trim().slice(0, 40)
      : "random";

  return {
    maxPlayers,
    undercoverCount,
    difficulty,
    category,
    clueSeconds: clampInt(base.clueSeconds, 15, 180, DEFAULT_CONFIG.clueSeconds),
    discussionSeconds: clampInt(base.discussionSeconds, 30, 300, DEFAULT_CONFIG.discussionSeconds),
    votingSeconds: clampInt(base.votingSeconds, 15, 120, DEFAULT_CONFIG.votingSeconds),
  };
}

// Re-clamp undercoverCount against the number of players actually present
// once the host hits "start" — the config may have been set when the lobby
// had more (or fewer) people than it does now.
export function clampUndercoverToPlayerCount(config: GameConfig, playerCount: number): number {
  const max = Math.max(1, Math.floor((playerCount - 1) / 2));
  return Math.min(config.undercoverCount, max);
}
