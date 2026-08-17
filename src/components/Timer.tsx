"use client";
import { useCountdown } from "@/hooks/useCountdown";

export function Timer({
  phaseEndsAt,
  totalSeconds,
}: {
  phaseEndsAt: number | null;
  totalSeconds: number;
}) {
  const secondsLeft = useCountdown(phaseEndsAt);
  if (secondsLeft === null) return null;

  const ratio = Math.min(1, Math.max(0, secondsLeft / totalSeconds));
  const urgent = secondsLeft <= 5;

  return (
    <div className="w-full">
      <div className="mb-1.5 flex items-center justify-between text-sm">
        <span className="text-muted">Temps restant</span>
        <span className={`font-mono font-bold ${urgent ? "text-danger" : "text-foreground"}`}>
          {secondsLeft}s
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-surface-2">
        <div
          className={`h-full rounded-full transition-all duration-200 ease-linear ${
            urgent ? "bg-danger" : "bg-primary"
          }`}
          style={{ width: `${ratio * 100}%` }}
        />
      </div>
    </div>
  );
}
