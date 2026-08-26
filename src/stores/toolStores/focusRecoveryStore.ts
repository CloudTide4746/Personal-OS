import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { BodyActivity, RecoveryVerdict, FocusRecoverySessionState } from "../../types";

const initialState = {
  currentStep: 0,
  whereWasI: "",
  nextStep: "",
  blocker: "",
  cutChecks: [] as string[],
  bodyActivity: null as BodyActivity | null,
  bodyDuration: 5,
  coolDuration: 3,
  verdict: null as RecoveryVerdict | null,
};

interface FocusRecoveryStore extends FocusRecoverySessionState {
  setCurrentStep: (step: number | string) => void;
  goNext: () => void;
  goPrev: () => void;
  setField: (field: string, value: unknown) => void;
  toggleCheck: (key: string) => void;
  reset: () => void;
}

export const useFocusRecoveryStore = create<FocusRecoveryStore>()(
  persist(
    (set) => ({
      ...initialState,

      setCurrentStep: (step) => set({ currentStep: step }),

      goNext: () =>
        set((s) => {
          const step = typeof s.currentStep === "number" ? s.currentStep + 1 : 5;
          return { currentStep: Math.min(step, 6) };
        }),

      goPrev: () =>
        set((s) => {
          if (typeof s.currentStep === "string") {
            const map: Record<string, number> = { "3b": 3, "4b": 4 };
            return { currentStep: map[s.currentStep] ?? 0 };
          }
          return { currentStep: Math.max(s.currentStep - 1, 0) };
        }),

      setField: (field, value) => set({ [field]: value }),

      toggleCheck: (key) =>
        set((s) => ({
          cutChecks: s.cutChecks.includes(key)
            ? s.cutChecks.filter((k) => k !== key)
            : [...s.cutChecks, key],
        })),

      reset: () => set(initialState),
    }),
    {
      name: "recovery-session-draft",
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
