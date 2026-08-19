"use client";
import { useEffect, useReducer, useState } from "react";
import {
  zeroToCentReducer,
  initialState,
  type ZeroToCentAction,
} from "@/lib/zeroToCent/engine";
import type { ZeroToCentState } from "@/lib/zeroToCent/types";

const STORAGE_KEY = "zeroToCent:gameState";

function loadPersisted(): ZeroToCentState | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ZeroToCentState) : null;
  } catch {
    return null;
  }
}

// Keeps the reducer's state mirrored into sessionStorage so an accidental
// page refresh mid-game doesn't wipe everyone's progress — the tab reopens
// exactly where the group left off. Cleared once back at SETUP (a finished
// or abandoned game shouldn't resurrect itself later).
//
// The persisted state is only ever read inside an effect, never during the
// initial render: reading sessionStorage synchronously in a useReducer
// initializer would make the client's first render diverge from the
// server-rendered HTML (always SETUP) and trigger a hydration mismatch.
export function useZeroToCentGame() {
  const [state, dispatch] = useReducer(zeroToCentReducer, initialState);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    // One-time load-from-storage on mount, deliberately after the first
    // paint (see the file-level comment on why this can't happen earlier).
    const persisted = loadPersisted();
    if (persisted) dispatch({ type: "HYDRATE", state: persisted });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return; // wait for the load attempt above to finish first
    try {
      if (state.phase === "SETUP") {
        sessionStorage.removeItem(STORAGE_KEY);
      } else {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // sessionStorage unavailable (private mode, quota...) — non-fatal
    }
  }, [state, hydrated]);

  return [state, dispatch] as [ZeroToCentState, React.Dispatch<ZeroToCentAction>];
}
