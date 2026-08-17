// Small pub/sub indirection so the game engine (pure state transitions) never
// has to import the Socket.IO layer directly — it just calls these, and
// server.ts wires the real implementations in at startup.
type StateListener = (code: string) => void;
type RoleRevealListener = (code: string) => void;
type PlayerNotice = (code: string, playerId: string, message: string) => void;

let onStateChange: StateListener = () => {};
let onRevealRoles: RoleRevealListener = () => {};
let onPlayerError: PlayerNotice = () => {};

export function setGameEventListeners(listeners: {
  onStateChange: StateListener;
  onRevealRoles: RoleRevealListener;
  onPlayerError?: PlayerNotice;
}) {
  onStateChange = listeners.onStateChange;
  onRevealRoles = listeners.onRevealRoles;
  if (listeners.onPlayerError) onPlayerError = listeners.onPlayerError;
}

export function emitStateChange(code: string) {
  onStateChange(code);
}

export function emitRevealRoles(code: string) {
  onRevealRoles(code);
}

export function emitPlayerError(code: string, playerId: string, message: string) {
  onPlayerError(code, playerId, message);
}
