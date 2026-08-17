"use client";
import { io, type Socket } from "socket.io-client";

let socket: Socket | null = null;

// One shared connection for the whole app: created lazily on first use and
// reused across screens so navigating between game phases never drops it.
export function getSocket(): Socket {
  if (!socket) {
    socket = io({
      // Connects lazily: the caller must have a valid `identity` cookie
      // (guest or logged-in) before the handshake happens, otherwise the
      // server rejects it. See useGame's ensureConnected().
      autoConnect: false,
      withCredentials: true,
      transports: ["websocket", "polling"],
    });
  }
  return socket;
}
