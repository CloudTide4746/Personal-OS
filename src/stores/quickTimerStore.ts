import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useEffect, useState } from "react";
import type { EffortCategory } from "../types/effort";

interface QuickTimerState {
  mode: "stopwatch" | "countdown";
  durationMin: number;
  taskTitle: string;
  category: EffortCategory;
  startedAt: number | null;
  elapsedSec: number;
  configure: (patch: Partial<Pick<QuickTimerState, "mode" | "durationMin" | "taskTitle" | "category">>) => void;
  start: () => void;
  pause: () => void;
  reset: () => void;
}

export function elapsedOf(state: Pick<QuickTimerState, "startedAt" | "elapsedSec" | "mode" | "durationMin">) {
  const elapsed = state.elapsedSec + (state.startedAt === null ? 0 : Math.max(0, Math.floor((Date.now() - state.startedAt) / 1000)));
  return state.mode === "countdown" ? Math.min(state.durationMin * 60, elapsed) : elapsed;
}

export const useQuickTimerStore = create<QuickTimerState>()(persist((set, get) => ({
  mode: "stopwatch",
  durationMin: 25,
  taskTitle: "",
  category: "main_tech",
  startedAt: null,
  elapsedSec: 0,
  configure: (patch) => set((state) => ({ ...patch, ...(patch.mode !== undefined && patch.mode !== state.mode ? { elapsedSec: 0, startedAt: null } : {}) })),
  start: () => {
    const state = get();
    if (state.startedAt !== null) return;
    set({ startedAt: Date.now(), elapsedSec: state.mode === "countdown" && elapsedOf(state) >= state.durationMin * 60 ? 0 : state.elapsedSec });
  },
  pause: () => {
    const state = get();
    if (state.startedAt !== null) set({ elapsedSec: elapsedOf(state), startedAt: null });
  },
  reset: () => set({ elapsedSec: 0, startedAt: null }),
}), { name: "personal-os-quick-timer" }));

// Electron windows share localStorage; keep both controls on the same clock.
window.addEventListener("storage", (event) => {
  if (event.key === "personal-os-quick-timer") void useQuickTimerStore.persist.rehydrate();
});

export function useQuickTimer() {
  const state = useQuickTimerStore();
  const [, tick] = useState(0);
  useEffect(() => {
    if (state.startedAt === null) return;
    const id = window.setInterval(() => {
      const current = useQuickTimerStore.getState();
      if (current.mode === "countdown" && elapsedOf(current) >= current.durationMin * 60) current.pause();
      tick((value) => value + 1);
    }, 250);
    return () => window.clearInterval(id);
  }, [state.startedAt]);
  const elapsedSec = elapsedOf(state);
  return { ...state, elapsedSec, remaining: state.mode === "countdown" ? Math.max(0, state.durationMin * 60 - elapsedSec) : elapsedSec, timerActive: state.startedAt !== null };
}
