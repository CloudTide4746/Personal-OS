import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { HardStartResistance, HardStartVerdict, HardStartSessionState } from "../../types";

const initialState = {
  currentStep: 0,
  topic: "",
  purpose: "",
  reconOnly: false,
  cutOffChecks: [] as string[],
  allowBad: false,
  resistance: null as HardStartResistance | null,
  experiment: "",
  firstAction: "",
  durationMin: 20,
  actualMin: 0,
  done: "",
  blocker: "",
  nextStep: "",
  verdict: null as HardStartVerdict | null,
};

interface HardStartStore extends HardStartSessionState {
  setCurrentStep: (step: number | string) => void;
  goNext: () => void;
  goPrev: () => void;
  setField: (field: string, value: unknown) => void;
  toggleCheck: (key: string) => void;
  reset: () => void;
}

export const useHardStartStore = create<HardStartStore>()(
  persist(
    (set) => ({
      ...initialState,

      setCurrentStep: (step) => set({ currentStep: step }),

      goNext: () =>
        set((s) => {
          const step = typeof s.currentStep === "number" ? s.currentStep + 1 : 8;
          return { currentStep: Math.min(step, 9) };
        }),

      goPrev: () =>
        set((s) => {
          const step = typeof s.currentStep === "number" ? Math.max(s.currentStep - 1, 0) : 7;
          return { currentStep: step };
        }),

      setField: (field, value) => set({ [field]: value }),

      toggleCheck: (key) =>
        set((s) => ({
          cutOffChecks: s.cutOffChecks.includes(key)
            ? s.cutOffChecks.filter((k) => k !== key)
            : [...s.cutOffChecks, key],
        })),

      reset: () => set(initialState),
    }),
    {
      name: "hardstart-session-draft",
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
        const { currentStep: _, ...form } = state;
        return form as unknown as typeof state;
      },
    }
  )
);
