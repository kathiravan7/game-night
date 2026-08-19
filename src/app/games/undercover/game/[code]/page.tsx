"use client";
import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { useGame, getRememberedDisplayName } from "@/hooks/useGame";
import { ConnectionBanner } from "@/components/ConnectionBanner";
import { LobbyView } from "./_components/LobbyView";
import { RevealView } from "./_components/RevealView";
import { CluesView } from "./_components/CluesView";
import { DiscussionView } from "./_components/DiscussionView";
import { VotingView } from "./_components/VotingView";
import { ResultsView } from "./_components/ResultsView";
import { GameOverView } from "./_components/GameOverView";

export default function GamePage() {
  const params = useParams<{ code: string }>();
  const code = (params.code ?? "").toUpperCase();
  const router = useRouter();
  const game = useGame();
  const [phase, setPhase] = useState<"joining" | "ready" | "failed">("joining");
  const attempted = useRef(false);

  useEffect(() => {
    if (attempted.current) return;
    attempted.current = true;
    (async () => {
      const name = getRememberedDisplayName() || "Joueur";
      const ok = await game.joinGame(code, name);
      setPhase(ok ? "ready" : "failed");
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  if (phase === "joining") {
    return (
      <main className="screen items-center justify-center">
        <p className="text-muted">Connexion à la partie {code}...</p>
      </main>
    );
  }

  if (phase === "failed" || !game.state) {
    return (
      <main className="screen items-center justify-center text-center">
        <div className="card w-full">
          <p className="text-lg font-semibold">Impossible de rejoindre</p>
          <p className="mt-2 text-sm text-muted">{game.error ?? "Cette partie n'existe pas ou plus."}</p>
          <Link href={`/games/undercover/join?code=${code}`} className="btn-primary mt-5 w-full">
            Essayer de rejoindre
          </Link>
          <Link href="/games/undercover" className="btn-ghost mt-2 w-full">
            Retour à l&apos;accueil
          </Link>
        </div>
      </main>
    );
  }

  const { state, playerId, myRole } = game;
  const me = state.players.find((p) => p.id === playerId);
  const isHost = me?.isHost ?? false;

  return (
    <>
      <ConnectionBanner connected={game.connected} />
      {(() => {
        switch (state.status) {
          case "LOBBY":
            return (
              <LobbyView
                state={state}
                isHost={isHost}
                onUpdateConfig={game.updateConfig}
                onStart={game.startGame}
                onLeave={async () => {
                  await game.leaveGame();
                  router.push("/games/undercover");
                }}
                error={game.error}
              />
            );
          case "REVEAL":
            return <RevealView myRole={myRole} state={state} />;
          case "CLUES":
            return (
              <CluesView state={state} playerId={playerId} onSubmitClue={game.submitClue} error={game.error} />
            );
          case "DISCUSSION":
            return (
              <DiscussionView
                state={state}
                isHost={isHost}
                onAdvance={game.forceAdvance}
              />
            );
          case "VOTING":
            return (
              <VotingView
                state={state}
                playerId={playerId}
                onVote={game.submitVote}
                error={game.error}
              />
            );
          case "RESULTS":
            return <ResultsView state={state} playerId={playerId} />;
          case "NEXT_ROUND":
            return (
              <main className="screen items-center justify-center text-center">
                <p className="animate-pop-in text-2xl font-bold">Manche {state.currentRound}...</p>
                <p className="mt-2 text-muted">Préparez vos prochains indices.</p>
              </main>
            );
          case "GAME_OVER":
            return (
              <GameOverView
                state={state}
                playerId={playerId}
                onLeave={async () => {
                  await game.leaveGame();
                  router.push("/games/undercover");
                }}
              />
            );
          default:
            return null;
        }
      })()}
    </>
  );
}
