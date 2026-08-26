import { create } from "zustand";
import { persist } from "zustand/middleware";

interface GameToStudySessionState {
  currentPhase: number | string;
  /* Phase 1 */
  selectedTasks: string[];
  /* Phase 2 */
  whatHappened: string;
  whatRemaining: string;
  minVictory: string;
  /* Phase 3 */
  lowDiffTask: string;
  /* Phase 4 */
  mainTask: string;
}

const initialState: GameToStudySessionState = {
  currentPhase: 0,
  selectedTasks: [],
  whatHappened: "",
  whatRemaining: "",
  minVictory: "",
  lowDiffTask: "",
  mainTask: "",
};

interface GameToStudyStore extends GameToStudySessionState {
  setCurrentPhase: (phase: number | string) => void;
  goNext: () => void;
  setField: (field: string, value: unknown) => void;
  toggleTask: (task: string) => void;
  reset: () => void;
}

export const useGameToStudyStore = create<GameToStudyStore>()(
  persist(
    (set) => ({
      ...initialState,

      setCurrentPhase: (phase) => set({ currentPhase: phase }),

      goNext: () =>
        set((s) => {
          if (typeof s.currentPhase === "string") {
            const map: Record<string, number> = { "3b": 4, "4b": 5 };
            return { currentPhase: map[s.currentPhase] ?? 0 };
          }
          return { currentPhase: s.currentPhase + 1 };
        }),

      setField: (field, value) => set({ [field]: value }),

      toggleTask: (task) =>
        set((s) => ({
          selectedTasks: s.selectedTasks.includes(task)
            ? s.selectedTasks.filter((t) => t !== task)
            : [...s.selectedTasks, task],
        })),

      reset: () => set(initialState),
    }),
    {
      name: "gametostudy-session-draft",
      storage: {
        getItem: (name) => {
          const s = sessionStorage.getItem(name);
          return s ? JSON.parse(s) : null;
        },
        setItem: (name, value) => sessionStorage.setItem(name, JSON.stringify(value)),
        removeItem: (name) => sessionStorage.removeItem(name),
      },
      partialize: (state) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { currentPhase: _, ...form } = state;
        return form as unknown as typeof state;
      },
    }
  )
);
