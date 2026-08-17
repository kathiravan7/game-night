import type { Server as HttpServer } from "http";
import { Server, type Socket } from "socket.io";
import { identityFromCookieHeader } from "@/server/auth/jwt";
import type { Identity } from "@/lib/types";
import { setGameEventListeners } from "@/server/game/events";
import { getGameByCode } from "@/server/game/store";
import { toPublicState } from "@/server/game/public";
import * as engine from "@/server/game/engine";
import { GameError } from "@/server/game/types";

interface SocketData {
  identity: Identity;
  code?: string;
  playerId?: string;
}

type GameSocket = Socket<
  Record<string, unknown>,
  Record<string, unknown>,
  Record<string, never>,
  SocketData
>;

function ack(cb: unknown, payload: { ok: true; [k: string]: unknown } | { ok: false; error: string }) {
  if (typeof cb === "function") cb(payload);
}

function errorMessage(err: unknown): string {
  if (err instanceof GameError) return err.message;
  if (err instanceof Error) return err.message;
  return "Une erreur est survenue.";
}

export function createSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_ORIGIN || true, credentials: true },
  });

  // Wire the game engine's pub/sub hooks to actual socket broadcasts.
  setGameEventListeners({
    onStateChange: (code) => {
      const game = getGameByCode(code);
      if (!game) return;
      io.to(code).emit("game:state", toPublicState(game));
    },
    onRevealRoles: (code) => {
      const game = getGameByCode(code);
      if (!game) return;
      for (const player of game.players.values()) {
        if (!player.socketId || !player.role || !player.word) continue;
        io.to(player.socketId).emit("role:reveal", { role: player.role, word: player.word });
      }
    },
  });

  io.use(async (socket: GameSocket, next) => {
    const identity = await identityFromCookieHeader(socket.handshake.headers.cookie);
    if (!identity) {
      next(new Error("UNAUTHENTICATED"));
      return;
    }
    socket.data.identity = identity;
    next();
  });

  io.on("connection", (socket: GameSocket) => {
    socket.on(
      "game:create",
      async (
        payload: { displayName: string; config?: Record<string, unknown> },
        cb: unknown
      ) => {
        try {
          const displayName = String(payload?.displayName ?? "").trim().slice(0, 20);
          if (!displayName) throw new GameError("Pseudo requis.", "INVALID_INPUT");
          const { game, hostPlayerId } = await engine.createGame(
            socket.data.identity,
            displayName,
            payload?.config as never
          );
          engine.attachSocket(game.code, hostPlayerId, socket.id);
          socket.data.code = game.code;
          socket.data.playerId = hostPlayerId;
          await socket.join(game.code);
          ack(cb, { ok: true, code: game.code, playerId: hostPlayerId, state: toPublicState(game) });
        } catch (err) {
          ack(cb, { ok: false, error: errorMessage(err) });
        }
      }
    );

    socket.on("game:join", async (payload: { code: string; displayName: string }, cb: unknown) => {
      try {
        const code = String(payload?.code ?? "").trim().toUpperCase();
        const displayName = String(payload?.displayName ?? "").trim().slice(0, 20);
        if (!code) throw new GameError("Code de partie requis.", "INVALID_INPUT");
        if (!displayName) throw new GameError("Pseudo requis.", "INVALID_INPUT");

        const { game, playerId } = await engine.joinOrReconnect(code, socket.data.identity, displayName);
        engine.attachSocket(code, playerId, socket.id);
        socket.data.code = code;
        socket.data.playerId = playerId;
        await socket.join(code);

        const myRole = engine.getMyRole(code, playerId);
        ack(cb, {
          ok: true,
          code,
          playerId,
          state: toPublicState(game),
          role: myRole ?? undefined,
        });
      } catch (err) {
        ack(cb, { ok: false, error: errorMessage(err) });
      }
    });

    socket.on("game:config", (payload: { config: Record<string, unknown> }, cb: unknown) => {
      try {
        if (!socket.data.code || !socket.data.playerId) throw new GameError("Pas dans une partie.", "NOT_IN_GAME");
        const game = engine.updateConfig(socket.data.code, socket.data.playerId, payload?.config as never);
        ack(cb, { ok: true, state: toPublicState(game) });
      } catch (err) {
        ack(cb, { ok: false, error: errorMessage(err) });
      }
    });

    socket.on("game:start", async (_payload: unknown, cb: unknown) => {
      try {
        if (!socket.data.code || !socket.data.playerId) throw new GameError("Pas dans une partie.", "NOT_IN_GAME");
        await engine.startGame(socket.data.code, socket.data.playerId);
        ack(cb, { ok: true });
      } catch (err) {
        ack(cb, { ok: false, error: errorMessage(err) });
      }
    });

    socket.on("clue:submit", async (payload: { text: string }, cb: unknown) => {
      try {
        if (!socket.data.code || !socket.data.playerId) throw new GameError("Pas dans une partie.", "NOT_IN_GAME");
        await engine.submitClue(socket.data.code, socket.data.playerId, String(payload?.text ?? ""));
        ack(cb, { ok: true });
      } catch (err) {
        ack(cb, { ok: false, error: errorMessage(err) });
      }
    });

    socket.on("discussion:advance", (_payload: unknown, cb: unknown) => {
      try {
        if (!socket.data.code || !socket.data.playerId) throw new GameError("Pas dans une partie.", "NOT_IN_GAME");
        engine.forceAdvanceToVoting(socket.data.code, socket.data.playerId);
        ack(cb, { ok: true });
      } catch (err) {
        ack(cb, { ok: false, error: errorMessage(err) });
      }
    });

    socket.on("vote:submit", async (payload: { targetId: string }, cb: unknown) => {
      try {
        if (!socket.data.code || !socket.data.playerId) throw new GameError("Pas dans une partie.", "NOT_IN_GAME");
        await engine.submitVote(socket.data.code, socket.data.playerId, String(payload?.targetId ?? ""));
        ack(cb, { ok: true });
      } catch (err) {
        ack(cb, { ok: false, error: errorMessage(err) });
      }
    });

    socket.on("game:leave", async (_payload: unknown, cb: unknown) => {
      try {
        if (socket.data.code && socket.data.playerId) {
          await engine.disconnectPlayer(socket.data.code, socket.data.playerId);
          await socket.leave(socket.data.code);
        }
        socket.data.code = undefined;
        socket.data.playerId = undefined;
        ack(cb, { ok: true });
      } catch (err) {
        ack(cb, { ok: false, error: errorMessage(err) });
      }
    });

    socket.on("disconnect", async () => {
      if (socket.data.code && socket.data.playerId) {
        await engine.disconnectPlayer(socket.data.code, socket.data.playerId);
      }
    });
  });

  return io;
}
