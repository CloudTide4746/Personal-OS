import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CbtSessionState, DistortionKey, ProblemType } from "../../types";

const initialState = {
  currentStep: 0,
  event: "",
  autoThought: "",
  anxietyBefore: 0,
  sadnessBefore: 0,
  shameBefore: 0,
  angerBefore: 0,
  behavior: "",
  fact: "",
  interpretation: "",
  prediction: "",
  targetThought: "",
  evidenceFor: "",
  evidenceAgainst: "",
  selectedDistortions: [] as DistortionKey[],
  friendView: "",
  confirmed: "",
  exaggerated: "",
  accurate: "",
  actionMini: "",
  selectedPType: null as ProblemType | null,
  solvableWhat: "",
  solvablePlan: "",
  pendingWhen: "",
  actionWhat: "",
  actionWhen: "",
  actionDuration: "",
  actionDone: "",
  experiment: "",
  anxietyAfter: 0,
  sadnessAfter: 0,
  shameAfter: 0,
  angerAfter: 0,
  oldThought: "",
  newThought: "",
  actionToday: "",
};

interface CbtStore extends CbtSessionState {
  setCurrentStep: (step: number) => void;
  nextStep: () => void;
  prevStep: () => void;
  setField: (field: string, value: unknown) => void;
  toggleDistortion: (key: DistortionKey) => void;
  reset: () => void;
}

export const useCbtStore = create<CbtStore>()(
  persist(
    (set) => ({
      ...initialState,

      setCurrentStep: (step) => set({ currentStep: step }),

      nextStep: () =>
        set((s) => ({ currentStep: Math.min(s.currentStep + 1, 7) })),

      prevStep: () =>
        set((s) => ({ currentStep: Math.max(s.currentStep - 1, 0) })),

      setField: (field, value) => set({ [field]: value }),

      toggleDistortion: (key) =>
        set((s) => ({
          selectedDistortions: s.selectedDistortions.includes(key)
            ? s.selectedDistortions.filter((k) => k !== key)
            : [...s.selectedDistortions, key],
        })),

      reset: () => set(initialState),
    }),
    {
      name: "cbt-session-draft",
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
