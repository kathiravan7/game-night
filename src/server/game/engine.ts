import type { Identity, GameConfig } from "@/lib/types";
import type { RuntimeGame, RuntimePlayer } from "./types";
import { GameError } from "./types";
import { getGameByCode, putGame, deleteGame } from "./store";
import { buildConfig, clampUndercoverToPlayerCount } from "./config";
import { generateUniqueGameCode } from "./codes";
import { assignRoles } from "./roles";
import { checkVictory } from "./victory";
import { calculateScore } from "./scoring";
import { generateTheme } from "@/server/ai";
import { emitStateChange, emitRevealRoles } from "./events";
import * as db from "./persistence";

const REVEAL_SECONDS = 10;
const RESULTS_SECONDS = 8;
const NEXT_ROUND_SECONDS = 4;
const MIN_PLAYERS_TO_START = 3;
const GAME_CLEANUP_MS = 10 * 60 * 1000;

function findPlayerByIdentity(game: RuntimeGame, identity: Identity): RuntimePlayer | undefined {
  return Array.from(game.players.values()).find((p) =>
    identity.kind === "user" ? p.userId === identity.userId : p.guestId === identity.guestId
  );
}

function scheduleTimer(game: RuntimeGame, ms: number, callback: () => void): void {
  if (game.phaseTimer) clearTimeout(game.phaseTimer);
  game.phaseEndsAt = Date.now() + ms;
  game.phaseTimer = setTimeout(() => {
    game.phaseTimer = null;
    callback();
  }, ms);
}

function clearTimer(game: RuntimeGame): void {
  if (game.phaseTimer) clearTimeout(game.phaseTimer);
  game.phaseTimer = null;
  game.phaseEndsAt = null;
}

function requireGame(code: string): RuntimeGame {
  const game = getGameByCode(code);
  if (!game) throw new GameError("Partie introuvable.", "NOT_FOUND");
  return game;
}

function requirePlayer(game: RuntimeGame, playerId: string): RuntimePlayer {
  const player = game.players.get(playerId);
  if (!player) throw new GameError("Joueur introuvable dans cette partie.", "NOT_FOUND");
  return player;
}

function requireHost(game: RuntimeGame, playerId: string): void {
  const player = requirePlayer(game, playerId);
  if (!player.isHost) throw new GameError("Seul l'hôte peut faire cette action.", "FORBIDDEN");
}

// ---------- Create / join / leave ----------

export async function createGame(
  identity: Identity,
  displayName: string,
  configInput: Partial<GameConfig> | undefined
): Promise<{ game: RuntimeGame; hostPlayerId: string }> {
  const config = buildConfig(configInput);
  const code = await generateUniqueGameCode();
  const gameId = await db.createGameRecord(code, config);
  const hostPlayerId = await db.addPlayerRecord(gameId, identity, displayName, 0, true);

  const game: RuntimeGame = {
    id: gameId,
    code,
    status: "LOBBY",
    config,
    players: new Map(),
    joinOrderCounter: 1,
    currentRound: 0,
    currentRoundDbId: null,
    clueOrder: [],
    clueTurnIndex: 0,
    category: null,
    civilWord: null,
    undercoverWord: null,
    eliminatedThisRound: null,
    votingResults: null,
    winner: null,
    finalScores: null,
    phaseEndsAt: null,
    phaseTimer: null,
    usedThemes: [],
    roundHistory: [],
    createdAt: Date.now(),
  };

  game.players.set(hostPlayerId, {
    id: hostPlayerId,
    userId: identity.kind === "user" ? identity.userId : null,
    guestId: identity.kind === "guest" ? identity.guestId : null,
    displayName,
    isHost: true,
    isAlive: true,
    isConnected: true,
    socketId: null,
    disconnectedAt: null,
    joinOrder: 0,
    role: null,
    word: null,
    clue: null,
    votedFor: null,
  });

  putGame(game);
  return { game, hostPlayerId };
}

export async function joinOrReconnect(
  code: string,
  identity: Identity,
  displayName: string
): Promise<{ game: RuntimeGame; playerId: string; isReconnect: boolean }> {
  const game = requireGame(code);

  const existing = findPlayerByIdentity(game, identity);
  if (existing) {
    existing.isConnected = true;
    existing.disconnectedAt = null;
    void db.setPlayerConnectionRecord(existing.id, true);
    emitStateChange(code);
    return { game, playerId: existing.id, isReconnect: true };
  }

  if (game.status !== "LOBBY") {
    throw new GameError("La partie a déjà commencé.", "ALREADY_STARTED");
  }
  if (game.players.size >= game.config.maxPlayers) {
    throw new GameError("La partie est complète.", "FULL");
  }
  const nameTaken = Array.from(game.players.values()).some(
    (p) => p.displayName.toLowerCase() === displayName.toLowerCase()
  );
  if (nameTaken) {
    throw new GameError("Ce pseudo est déjà utilisé dans cette partie.", "NAME_TAKEN");
  }

  const joinOrder = game.joinOrderCounter++;
  const playerId = await db.addPlayerRecord(game.id, identity, displayName, joinOrder, false);
  game.players.set(playerId, {
    id: playerId,
    userId: identity.kind === "user" ? identity.userId : null,
    guestId: identity.kind === "guest" ? identity.guestId : null,
    displayName,
    isHost: false,
    isAlive: true,
    isConnected: true,
    socketId: null,
    disconnectedAt: null,
    joinOrder,
    role: null,
    word: null,
    clue: null,
    votedFor: null,
  });

  emitStateChange(code);
  return { game, playerId, isReconnect: false };
}

function promoteNewHost(game: RuntimeGame, excludePlayerId: string): void {
  const candidates = Array.from(game.players.values())
    .filter((p) => p.id !== excludePlayerId && p.isConnected)
    .sort((a, b) => a.joinOrder - b.joinOrder);
  const next = candidates[0];
  if (next) {
    next.isHost = true;
    void db.setHostRecord(next.id, true);
  }
}

export async function disconnectPlayer(code: string, playerId: string): Promise<void> {
  const game = getGameByCode(code);
  if (!game) return;
  const player = game.players.get(playerId);
  if (!player) return;

  if (game.status === "LOBBY") {
    game.players.delete(playerId);
    void db.removePlayerRecord(playerId);
    if (player.isHost) promoteNewHost(game, playerId);
    if (game.players.size === 0) {
      deleteGame(code);
      return;
    }
    emitStateChange(code);
    return;
  }

  player.isConnected = false;
  player.disconnectedAt = Date.now();
  void db.setPlayerConnectionRecord(playerId, false);
  if (player.isHost) promoteNewHost(game, playerId);
  emitStateChange(code);
}

export function updateConfig(
  code: string,
  requesterId: string,
  partial: Partial<GameConfig>
): RuntimeGame {
  const game = requireGame(code);
  requireHost(game, requesterId);
  if (game.status !== "LOBBY") {
    throw new GameError("Impossible de changer les paramètres après le lancement.", "INVALID_PHASE");
  }
  game.config = buildConfig({ ...game.config, ...partial });
  void db.updateGameConfigRecord(game.id, game.config);
  emitStateChange(code);
  return game;
}

// ---------- Game flow ----------

export async function startGame(code: string, requesterId: string): Promise<void> {
  const game = requireGame(code);
  requireHost(game, requesterId);
  if (game.status !== "LOBBY") {
    throw new GameError("La partie a déjà démarré.", "INVALID_PHASE");
  }
  const players = Array.from(game.players.values());
  if (players.length < MIN_PLAYERS_TO_START) {
    throw new GameError(`Il faut au moins ${MIN_PLAYERS_TO_START} joueurs pour démarrer.`, "NOT_ENOUGH_PLAYERS");
  }

  const undercoverCount = clampUndercoverToPlayerCount(game.config, players.length);
  const theme = await generateTheme({
    category: game.config.category,
    difficulty: game.config.difficulty as "easy" | "medium" | "hard",
    avoid: game.usedThemes,
  });

  assignRoles(players, undercoverCount, theme.civilWord, theme.undercoverWord);
  game.category = theme.category;
  game.civilWord = theme.civilWord;
  game.undercoverWord = theme.undercoverWord;
  game.usedThemes.push({ civilWord: theme.civilWord, undercoverWord: theme.undercoverWord });
  game.currentRound = 1;

  await db.startGameRecord(game.id, theme.id, players);
  game.currentRoundDbId = await db.createRoundRecord(game.id, 1);

  game.status = "REVEAL";
  scheduleTimer(game, REVEAL_SECONDS * 1000, () => transitionToClues(game));
  emitStateChange(code);
  emitRevealRoles(code);
}

function transitionToClues(game: RuntimeGame): void {
  const alive = Array.from(game.players.values()).filter((p) => p.isAlive);
  game.clueOrder = shuffleIds(alive.map((p) => p.id));
  game.clueTurnIndex = 0;
  game.status = "CLUES";
  scheduleTimer(game, game.config.clueSeconds * 1000, () => handleClueTimeout(game));
  emitStateChange(game.code);
}

function shuffleIds(ids: string[]): string[] {
  const arr = [...ids];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function handleClueTimeout(game: RuntimeGame): void {
  const currentId = game.clueOrder[game.clueTurnIndex];
  const player = currentId ? game.players.get(currentId) : undefined;
  if (player && player.clue === null) {
    player.clue = "";
  }
  advanceClueTurn(game);
}

export async function submitClue(code: string, playerId: string, text: string): Promise<void> {
  const game = requireGame(code);
  if (game.status !== "CLUES") {
    throw new GameError("Ce n'est pas la phase des indices.", "INVALID_PHASE");
  }
  const currentId = game.clueOrder[game.clueTurnIndex];
  if (currentId !== playerId) {
    throw new GameError("Ce n'est pas ton tour.", "NOT_YOUR_TURN");
  }
  const player = requirePlayer(game, playerId);
  if (player.clue !== null) {
    throw new GameError("Indice déjà envoyé.", "ALREADY_SUBMITTED");
  }
  const trimmed = text.trim().slice(0, 100);
  if (trimmed.length === 0) {
    throw new GameError("L'indice ne peut pas être vide.", "INVALID_INPUT");
  }

  player.clue = trimmed;
  if (game.currentRoundDbId) {
    await db.saveClueRecord(game.currentRoundDbId, playerId, trimmed, game.clueTurnIndex);
  }
  advanceClueTurn(game);
}

function advanceClueTurn(game: RuntimeGame): void {
  game.clueTurnIndex += 1;
  if (game.clueTurnIndex < game.clueOrder.length) {
    scheduleTimer(game, game.config.clueSeconds * 1000, () => handleClueTimeout(game));
    emitStateChange(game.code);
    return;
  }
  transitionToDiscussion(game);
}

function transitionToDiscussion(game: RuntimeGame): void {
  game.status = "DISCUSSION";
  scheduleTimer(game, game.config.discussionSeconds * 1000, () => transitionToVoting(game));
  emitStateChange(game.code);
}

export function forceAdvanceToVoting(code: string, requesterId: string): void {
  const game = requireGame(code);
  requireHost(game, requesterId);
  if (game.status !== "DISCUSSION") {
    throw new GameError("Impossible d'avancer maintenant.", "INVALID_PHASE");
  }
  transitionToVoting(game);
}

function transitionToVoting(game: RuntimeGame): void {
  for (const player of game.players.values()) {
    if (player.isAlive) player.votedFor = null;
  }
  game.status = "VOTING";
  scheduleTimer(game, game.config.votingSeconds * 1000, () => tallyVotes(game));
  emitStateChange(game.code);
}

export async function submitVote(code: string, voterId: string, targetId: string): Promise<void> {
  const game = requireGame(code);
  if (game.status !== "VOTING") {
    throw new GameError("Ce n'est pas la phase de vote.", "INVALID_PHASE");
  }
  const voter = requirePlayer(game, voterId);
  if (!voter.isAlive) {
    throw new GameError("Les joueurs éliminés ne peuvent pas voter.", "FORBIDDEN");
  }
  if (voter.votedFor !== null) {
    throw new GameError("Tu as déjà voté.", "ALREADY_VOTED");
  }
  if (targetId === voterId) {
    throw new GameError("Impossible de voter pour toi-même.", "INVALID_TARGET");
  }
  const target = game.players.get(targetId);
  if (!target || !target.isAlive) {
    throw new GameError("Cible de vote invalide.", "INVALID_TARGET");
  }

  voter.votedFor = targetId;
  if (game.currentRoundDbId) {
    await db.saveVoteRecord(game.currentRoundDbId, voterId, targetId);
  }
  emitStateChange(code);

  const alive = Array.from(game.players.values()).filter((p) => p.isAlive);
  const allVoted = alive.every((p) => p.votedFor !== null);
  if (allVoted) {
    tallyVotes(game);
  }
}

function tallyVotes(game: RuntimeGame): void {
  if (game.status !== "VOTING") return;
  clearTimer(game);

  const alive = Array.from(game.players.values()).filter((p) => p.isAlive);
  const votes = alive
    .filter((p) => p.votedFor !== null)
    .map((p) => ({ voterId: p.id, targetId: p.votedFor as string }));

  const counts = new Map<string, number>();
  for (const v of votes) counts.set(v.targetId, (counts.get(v.targetId) ?? 0) + 1);

  const results = Array.from(counts.entries())
    .map(([targetId, count]) => ({ targetId, votes: count }))
    .sort((a, b) => b.votes - a.votes);

  const maxVotes = results[0]?.votes ?? 0;
  const topTargets = results.filter((r) => r.votes === maxVotes);
  const eliminatedPlayerId = maxVotes > 0 && topTargets.length === 1 ? topTargets[0].targetId : null;

  game.votingResults = results;

  if (eliminatedPlayerId) {
    const eliminated = game.players.get(eliminatedPlayerId);
    if (eliminated) {
      eliminated.isAlive = false;
      void db.eliminatePlayerRecord(eliminatedPlayerId);
      game.eliminatedThisRound = { playerId: eliminatedPlayerId, role: eliminated.role! };
    }
  } else {
    game.eliminatedThisRound = null;
  }

  game.roundHistory.push({ round: game.currentRound, votes, eliminatedPlayerId });
  if (game.currentRoundDbId) {
    void db.finishRoundRecord(game.currentRoundDbId, eliminatedPlayerId);
  }

  game.status = "RESULTS";
  scheduleTimer(game, RESULTS_SECONDS * 1000, () => proceedAfterResults(game));
  emitStateChange(game.code);
}

async function proceedAfterResults(game: RuntimeGame): Promise<void> {
  const winner = checkVictory(Array.from(game.players.values()));

  if (winner) {
    const players = Array.from(game.players.values());
    const scores = calculateScore(players, game.roundHistory, winner);
    game.status = "GAME_OVER";
    game.winner = winner;
    game.finalScores = scores;
    clearTimer(game);
    emitStateChange(game.code);
    await db.finalizeGameRecord(game.id, winner, scores, players, game.roundHistory);
    setTimeout(() => deleteGame(game.code), GAME_CLEANUP_MS);
    return;
  }

  game.currentRound += 1;
  game.currentRoundDbId = await db.createRoundRecord(game.id, game.currentRound);
  for (const player of game.players.values()) {
    if (player.isAlive) {
      player.clue = null;
      player.votedFor = null;
    }
  }
  game.eliminatedThisRound = null;
  game.votingResults = null;
  game.status = "NEXT_ROUND";
  scheduleTimer(game, NEXT_ROUND_SECONDS * 1000, () => transitionToClues(game));
  emitStateChange(game.code);
}

// ---------- Read helpers ----------

export function getMyRole(code: string, playerId: string): { role: "CIVIL" | "UNDERCOVER"; word: string } | null {
  const game = getGameByCode(code);
  if (!game) return null;
  const player = game.players.get(playerId);
  if (!player || !player.role || !player.word) return null;
  return { role: player.role, word: player.word };
}

export function attachSocket(code: string, playerId: string, socketId: string): void {
  const game = getGameByCode(code);
  if (!game) return;
  const player = game.players.get(playerId);
  if (!player) return;
  player.socketId = socketId;
  player.isConnected = true;
  player.disconnectedAt = null;
}

export function findPlayerBySocket(code: string, socketId: string): RuntimePlayer | undefined {
  const game = getGameByCode(code);
  if (!game) return undefined;
  return Array.from(game.players.values()).find((p) => p.socketId === socketId);
}
