"use client";
import { useState } from "react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import type { RoundAnswer, ZeroToCentPlayer } from "@/lib/zeroToCent/types";

function RankItem({
  id,
  index,
  playerName,
  word,
  total,
  onMove,
}: {
  id: string;
  index: number;
  playerName: string;
  word: string;
  total: number;
  onMove: (delta: number) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`card !p-3 flex items-center gap-3 ${isDragging ? "z-10 shadow-2xl" : ""}`}
    >
      <span className="w-6 shrink-0 text-center font-black text-muted">{index + 1}</span>
      <div className="flex-1">
        <div className="text-xs text-muted">{playerName}</div>
        <div className="text-lg font-bold">{word}</div>
      </div>
      <div className="flex flex-col gap-0.5">
        <button
          type="button"
          onClick={() => onMove(-1)}
          disabled={index === 0}
          className="rounded-lg px-2 py-1 text-muted disabled:opacity-20"
          aria-label="Monter"
        >
          ▲
        </button>
        <button
          type="button"
          onClick={() => onMove(1)}
          disabled={index === total - 1}
          className="rounded-lg px-2 py-1 text-muted disabled:opacity-20"
          aria-label="Descendre"
        >
          ▼
        </button>
      </div>
      <button
        type="button"
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none px-1 py-2 text-xl text-muted active:cursor-grabbing"
        aria-label={`Glisser ${playerName}`}
      >
        ☰
      </button>
    </div>
  );
}

export function RankingScreen({
  theme,
  order,
  players,
  answers,
  onReorder,
  onConfirm,
}: {
  theme: string;
  order: string[];
  players: ZeroToCentPlayer[];
  answers: Record<string, RoundAnswer>;
  onReorder: (order: string[]) => void;
  onConfirm: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const playerName = (id: string) => players.find((p) => p.id === id)?.name ?? "?";

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const oldIndex = order.indexOf(String(active.id));
    const newIndex = order.indexOf(String(over.id));
    if (oldIndex === -1 || newIndex === -1) return;
    onReorder(arrayMove(order, oldIndex, newIndex));
  }

  function move(index: number, delta: number) {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    onReorder(arrayMove(order, index, target));
  }

  return (
    <main className="screen">
      <div className="mb-4 text-center">
        <p className="text-sm font-semibold tracking-widest text-muted">💬 CLASSEMENT</p>
        <h1 className="mt-1 text-lg font-bold">{theme}</h1>
        <p className="mt-2 text-sm text-muted">
          Tout le monde a répondu. Discutez et classez les réponses du plus petit au plus grand.
        </p>
      </div>

      <div className="mb-3 flex justify-between text-xs text-muted">
        <span>0</span>
        <span>100</span>
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={order} strategy={verticalListSortingStrategy}>
          <div className="space-y-2">
            {order.map((playerId, index) => (
              <RankItem
                key={playerId}
                id={playerId}
                index={index}
                total={order.length}
                playerName={playerName(playerId)}
                word={answers[playerId]?.word ?? ""}
                onMove={(delta) => move(index, delta)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      <button
        onClick={() => setConfirming(true)}
        className="btn-primary mt-6 w-full text-lg"
      >
        🔥 Valider le classement
      </button>

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-5">
          <div className="animate-pop-in card w-full max-w-sm text-center">
            <p className="text-lg font-semibold">Êtes-vous sûrs de votre classement ?</p>
            <p className="mt-2 text-sm text-muted">Les nombres secrets seront révélés.</p>
            <div className="mt-5 flex gap-3">
              <button className="btn-secondary flex-1" onClick={() => setConfirming(false)}>
                Annuler
              </button>
              <button className="btn-primary flex-1" onClick={onConfirm}>
                Confirmer
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
