"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useZeroToCentGame } from "@/hooks/useZeroToCentGame";
import { SetupScreen } from "./_components/SetupScreen";
import { NumberRevealScreen } from "./_components/NumberRevealScreen";
import { AnswerScreen } from "./_components/AnswerScreen";
import { RankingScreen } from "./_components/RankingScreen";
import { RevealResultScreen } from "./_components/RevealResultScreen";
import { RoundSummaryScreen } from "./_components/RoundSummaryScreen";
import { FinalScoreScreen } from "./_components/FinalScoreScreen";

export default function ZeroToCentPage() {
  const router = useRouter();
  const [state, dispatch] = useZeroToCentGame();

  function quit() {
    dispatch({ type: "RESTART" });
    router.push("/");
  }

  if (state.phase === "SETUP") {
    return (
      <>
        <div className="mx-auto w-full max-w-md px-5 pt-4">
          <Link href="/" className="text-sm text-muted underline">
            ← Tous les jeux
          </Link>
        </div>
        <SetupScreen onStart={(playerNames, config) => dispatch({ type: "START_GAME", playerNames, config })} />
      </>
    );
  }

  const round = state.round;
  if (!round) return null;

  const quitBar = (
    <div className="mx-auto flex w-full max-w-md items-center justify-between px-5 pt-4">
      <span className="text-xs font-semibold tracking-widest text-muted">
        MANCHE {round.round}/{state.config.totalRounds}
      </span>
      <button onClick={quit} className="text-sm text-muted underline">
        Quitter
      </button>
    </div>
  );

  switch (state.phase) {
    case "REVEAL_NUMBER": {
      const playerId = round.turnOrder[round.numberRevealIndex];
      const player = state.players.find((p) => p.id === playerId);
      if (!player) return null;
      return (
        <>
          {quitBar}
          <NumberRevealScreen
            key={playerId}
            playerName={player.name}
            number={round.answers[playerId].number}
            progressIndex={round.numberRevealIndex}
            progressTotal={round.turnOrder.length}
            onAck={() => dispatch({ type: "ACK_NUMBER" })}
          />
        </>
      );
    }

    case "ANSWER": {
      const playerId = round.turnOrder[round.answerIndex];
      const player = state.players.find((p) => p.id === playerId);
      if (!player) return null;
      return (
        <>
          {quitBar}
          <AnswerScreen
            key={playerId}
            playerName={player.name}
            number={round.answers[playerId].number}
            theme={round.theme}
            progressIndex={round.answerIndex}
            progressTotal={round.turnOrder.length}
            onSubmit={(word) => dispatch({ type: "SUBMIT_ANSWER", word })}
          />
        </>
      );
    }

    case "RANKING":
      if (!round.proposedOrder) return null;
      return (
        <>
          {quitBar}
          <RankingScreen
            theme={round.theme}
            order={round.proposedOrder}
            players={state.players}
            answers={round.answers}
            onReorder={(order) => dispatch({ type: "SET_PROPOSED_ORDER", order })}
            onConfirm={() => dispatch({ type: "CONFIRM_RANKING" })}
          />
        </>
      );

    case "REVEAL_RESULT":
      if (!round.result) return null;
      return (
        <RevealResultScreen
          result={round.result}
          players={state.players}
          answers={round.answers}
          onContinue={() => dispatch({ type: "CONTINUE_AFTER_REVEAL" })}
        />
      );

    case "ROUND_SUMMARY":
      return (
        <RoundSummaryScreen
          players={state.players}
          roundNumber={round.round}
          totalRounds={state.config.totalRounds}
          isLastRound={state.history.length >= state.config.totalRounds}
          onNext={() => dispatch({ type: "NEXT_ROUND" })}
        />
      );

    case "FINAL_SCORE":
      return (
        <FinalScoreScreen players={state.players} onRestart={() => dispatch({ type: "RESTART" })} />
      );

    default:
      return null;
  }
}
