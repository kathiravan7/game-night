"use client";
import { useEffect, useState } from "react";

// Purely a display helper: the server is the only authority on when a phase
// actually ends (it drives transitions itself via its own timers). This just
// renders a countdown toward the `phaseEndsAt` epoch timestamp the server
// last broadcast, and resyncs instantly whenever a fresh one arrives.
export function useCountdown(phaseEndsAt: number | null): number | null {
  // Reading the wall clock is inherently impure, so it's confined to effect
  // callbacks (the initial tick included) rather than render or a useState
  // initializer, per react-hooks/purity.
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!phaseEndsAt) {
      const id = setTimeout(() => setSecondsLeft(null), 0);
      return () => clearTimeout(id);
    }
    const tick = () => {
      setSecondsLeft(Math.max(0, Math.ceil((phaseEndsAt - Date.now()) / 1000)));
    };
    const initial = setTimeout(tick, 0);
    const id = setInterval(tick, 250);
    return () => {
      clearTimeout(initial);
      clearInterval(id);
    };
  }, [phaseEndsAt]);

  return secondsLeft;
}
