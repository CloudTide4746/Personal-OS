export type HardStartResistance =
  | "unknown_step"
  | "fear_wrong"
  | "maybe_useless"
  | "too_complex"
  | "low_energy";

export type HardStartVerdict = "go" | "stuck" | "stop" | "later";

export interface HardStartRecord {
  id?: number;
  legacyId: string;
  createdAt: Date;
  topic: string;
  purpose: string;
  reconOnly: boolean;
  cutOffChecks: string[];
  allowBad: boolean;
  resistance: HardStartResistance | null;
  experiment: string;
  firstAction: string;
  durationMin: number;
  actualMin: number;
  done: string;
  blocker: string;
  nextStep: string;
  verdict: HardStartVerdict | null;
}

export interface HardStartSessionState {
  currentStep: number | string;
  topic: string;
  purpose: string;
  reconOnly: boolean;
  cutOffChecks: string[];
  allowBad: boolean;
  resistance: HardStartResistance | null;
  experiment: string;
  firstAction: string;
  durationMin: number;
  actualMin: number;
  done: string;
  blocker: string;
  nextStep: string;
  verdict: HardStartVerdict | null;
}
