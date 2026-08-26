export type RecoveryVerdict = "go" | "rest" | "stop";
export type BodyActivity = "walk" | "stretch" | "wash" | "exercise" | "tidy";

export interface FocusRecoveryRecord {
  id?: number;
  legacyId: string;
  createdAt: Date;
  whereWasI: string;
  nextStep: string;
  blocker: string;
  cutChecks: string[];
  bodyActivity: BodyActivity | null;
  bodyDuration: number;
  coolDuration: number;
  verdict: RecoveryVerdict | null;
}

export interface FocusRecoverySessionState {
  currentStep: number | string;
  whereWasI: string;
  nextStep: string;
  blocker: string;
  cutChecks: string[];
  bodyActivity: BodyActivity | null;
  bodyDuration: number;
  coolDuration: number;
  verdict: RecoveryVerdict | null;
}
