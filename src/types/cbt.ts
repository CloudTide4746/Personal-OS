export type ProblemType = "solvable" | "pending" | "uncontrollable";

export type DistortionKey =
  | "overgeneralization"
  | "mindreading"
  | "catastrophizing"
  | "emotional_reasoning"
  | "labeling"
  | "all_or_nothing";

export interface MoodScores {
  anxiety: number;
  sadness: number;
  shame: number;
  anger: number;
}

export interface CbtRecord {
  id?: number;
  legacyId: string;
  createdAt: Date;
  updatedAt: Date;
  /* Step 1 */
  event: string;
  autoThought: string;
  anxietyBefore: number;
  sadnessBefore: number;
  shameBefore: number;
  angerBefore: number;
  behavior: string;
  /* Step 2 */
  fact: string;
  interpretation: string;
  prediction: string;
  /* Step 3 */
  targetThought: string;
  evidenceFor: string;
  evidenceAgainst: string;
  distortions: DistortionKey[];
  friendView: string;
  /* Step 4 */
  confirmed: string;
  exaggerated: string;
  accurate: string;
  actionMini: string;
  /* Step 5 */
  problemType: ProblemType;
  solvableWhat: string;
  solvablePlan: string;
  pendingWhen: string;
  /* Step 6 */
  actionWhat: string;
  actionWhen: string;
  actionDuration: string;
  actionDone: string;
  experiment: string;
  /* Step 7 */
  anxietyAfter: number;
  sadnessAfter: number;
  shameAfter: number;
  angerAfter: number;
  oldThought: string;
  newThought: string;
  actionToday: string;
  /* AI Notes */
  aiNote: string;
}

export interface CbtSessionState {
  currentStep: number;
  /* Step 1 */
  event: string;
  autoThought: string;
  anxietyBefore: number;
  sadnessBefore: number;
  shameBefore: number;
  angerBefore: number;
  behavior: string;
  /* Step 2 */
  fact: string;
  interpretation: string;
  prediction: string;
  /* Step 3 */
  targetThought: string;
  evidenceFor: string;
  evidenceAgainst: string;
  selectedDistortions: DistortionKey[];
  friendView: string;
  /* Step 4 */
  confirmed: string;
  exaggerated: string;
  accurate: string;
  actionMini: string;
  /* Step 5 */
  selectedPType: ProblemType | null;
  solvableWhat: string;
  solvablePlan: string;
  pendingWhen: string;
  /* Step 6 */
  actionWhat: string;
  actionWhen: string;
  actionDuration: string;
  actionDone: string;
  experiment: string;
  /* Step 7 */
  anxietyAfter: number;
  sadnessAfter: number;
  shameAfter: number;
  angerAfter: number;
  oldThought: string;
  newThought: string;
  actionToday: string;
}
