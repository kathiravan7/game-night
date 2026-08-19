"use client";
import { useState } from "react";
import type { MyRoleInfo, PublicGameState } from "@/lib/types";
import { Timer } from "@/components/Timer";

export function RevealView({
  myRole,
  state,
}: {
  myRole: MyRoleInfo | null;
  state: PublicGameState;
}) {
  const [revealed, setRevealed] = useState(false);

  return (
    <main className="screen items-center justify-center text-center">
      {!myRole ? (
        <p className="text-muted">Attribution des rôles...</p>
      ) : !revealed ? (
        <button
          onClick={() => setRevealed(true)}
          className="animate-pulse-ring animate-pop-in flex h-40 w-40 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 text-lg font-bold text-white shadow-2xl"
        >
          Touche pour
          <br />
          révéler
        </button>
      ) : (
        <div className="animate-pop-in w-full">
          <p className="text-sm font-semibold tracking-widest text-muted">TON RÔLE</p>
          <div
            className={`mt-3 rounded-3xl border-2 p-8 ${
              myRole.role === "CIVIL"
                ? "border-civil bg-civil/10"
                : "border-undercover bg-undercover/10"
            }`}
          >
            <p className="text-4xl">{myRole.role === "CIVIL" ? "🟢" : "🔴"}</p>
            <p
              className={`mt-2 text-2xl font-black ${
                myRole.role === "CIVIL" ? "text-civil" : "text-undercover"
              }`}
            >
              {myRole.role === "CIVIL" ? "CIVIL" : "UNDERCOVER"}
            </p>
            <p className="mt-6 text-sm text-muted">Ton mot</p>
            <p className="mt-1 text-3xl font-bold">{myRole.word}</p>
          </div>
          <p className="mt-4 text-xs text-muted">
            Ne montre pas ton écran aux autres joueurs.
          </p>
        </div>
      )}

      <div className="mt-8 w-full">
        <Timer phaseEndsAt={state.phaseEndsAt} totalSeconds={10} />
      </div>
    </main>
  );
}
