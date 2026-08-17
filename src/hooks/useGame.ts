"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { getSocket } from "@/lib/socketClient";
import type { PublicGameState, MyRoleInfo, GameConfig } from "@/lib/types";

interface AckOk {
  ok: true;
  [key: string]: unknown;
}
interface AckErr {
  ok: false;
  error: string;
}
type Ack = AckOk | AckErr;

const LAST_NAME_KEY = "undercover:lastDisplayName";

export function rememberDisplayName(name: string) {
  try {
    localStorage.setItem(LAST_NAME_KEY, name);
  } catch {
    // localStorage unavailable (private mode, etc.) — non-fatal
  }
}

export function getRememberedDisplayName(): string {
  try {
    return localStorage.getItem(LAST_NAME_KEY) ?? "";
  } catch {
    return "";
  }
}

function emitAsync(
  socket: ReturnType<typeof getSocket>,
  event: string,
  payload: unknown
): Promise<Ack> {
  return new Promise((resolve) => {
    socket.timeout(10000).emit(event, payload, (timeoutErr: Error | null, response: Ack) => {
      if (timeoutErr) {
        resolve({ ok: false, error: "Le serveur ne répond pas. Vérifie ta connexion." });
        return;
      }
      resolve(response ?? { ok: false, error: "Réponse invalide du serveur." });
    });
  });
}

export function useGame() {
  const socketRef = useRef(getSocket());
  const [connected, setConnected] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [state, setState] = useState<PublicGameState | null>(null);
  const [myRole, setMyRole] = useState<MyRoleInfo | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const socket = socketRef.current;
    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onState = (s: PublicGameState) => setState(s);
    const onRole = (r: MyRoleInfo) => setMyRole(r);

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("game:state", onState);
    socket.on("role:reveal", onRole);
    setConnected(socket.connected);

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("game:state", onState);
      socket.off("role:reveal", onRole);
    };
  }, []);

  const ensureConnected = useCallback(async (): Promise<boolean> => {
    const socket = socketRef.current;
    if (socket.connected) return true;
    return new Promise((resolve) => {
      const onConnect = () => {
        socket.off("connect_error", onError);
        resolve(true);
      };
      const onError = () => {
        socket.off("connect", onConnect);
        setError("Impossible de se connecter au serveur. Réessaie.");
        resolve(false);
      };
      socket.once("connect", onConnect);
      socket.once("connect_error", onError);
      socket.connect();
    });
  }, []);

  const createGame = useCallback(
    async (displayName: string, config: Partial<GameConfig>) => {
      setError(null);
      rememberDisplayName(displayName);
      if (!(await ensureConnected())) return null;
      const res = await emitAsync(socketRef.current, "game:create", { displayName, config });
      if (!res.ok) {
        setError(res.error);
        return null;
      }
      setCode(res.code as string);
      setPlayerId(res.playerId as string);
      setState(res.state as PublicGameState);
      return res.code as string;
    },
    [ensureConnected]
  );

  const joinGame = useCallback(async (gameCode: string, displayName: string) => {
    setError(null);
    rememberDisplayName(displayName);
    if (!(await ensureConnected())) return false;
    const res = await emitAsync(socketRef.current, "game:join", {
      code: gameCode.toUpperCase(),
      displayName,
    });
    if (!res.ok) {
      setError(res.error);
      return false;
    }
    setCode(gameCode.toUpperCase());
    setPlayerId(res.playerId as string);
    setState(res.state as PublicGameState);
    if (res.role) setMyRole(res.role as MyRoleInfo);
    return true;
  }, [ensureConnected]);

  const updateConfig = useCallback(async (config: Partial<GameConfig>) => {
    const res = await emitAsync(socketRef.current, "game:config", { config });
    if (!res.ok) setError(res.error);
  }, []);

  const startGame = useCallback(async () => {
    const res = await emitAsync(socketRef.current, "game:start", {});
    if (!res.ok) setError(res.error);
    return res.ok;
  }, []);

  const submitClue = useCallback(async (text: string) => {
    const res = await emitAsync(socketRef.current, "clue:submit", { text });
    if (!res.ok) setError(res.error);
    return res.ok;
  }, []);

  const forceAdvance = useCallback(async () => {
    const res = await emitAsync(socketRef.current, "discussion:advance", {});
    if (!res.ok) setError(res.error);
  }, []);

  const submitVote = useCallback(async (targetId: string) => {
    const res = await emitAsync(socketRef.current, "vote:submit", { targetId });
    if (!res.ok) setError(res.error);
    return res.ok;
  }, []);

  const leaveGame = useCallback(async () => {
    await emitAsync(socketRef.current, "game:leave", {});
    setCode(null);
    setPlayerId(null);
    setState(null);
    setMyRole(null);
  }, []);

  return {
    connected,
    code,
    playerId,
    state,
    myRole,
    error,
    setError,
    createGame,
    joinGame,
    updateConfig,
    startGame,
    submitClue,
    forceAdvance,
    submitVote,
    leaveGame,
  };
}
