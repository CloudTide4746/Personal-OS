export type RuminationTrigger = "relationship" | "self_attack" | "avoidance" | "old_records";
export type PenaltyType = "focus" | "gym" | "cardio" | "meal";
export type RuminationStatus = "pending" | "running" | "review" | "completed" | "missed" | "escalated";
export type ChallengeStatus = "selecting" | "active" | "completed" | "overdue";

export interface RuminationRecord {
  id?: number;
  legacyId: string;
  createdAt: Date;
  kind: "cut" | "violation";
  triggers: RuminationTrigger[];
  summary: string;
  durationMinutes: number;
  importantTaskPending: boolean;
  exercisedToday: boolean;
  strengthTrainedToday: boolean;
  recommendedPenalty: PenaltyType | null;
  actualPenalty: PenaltyType | null;
  changeReason: string;
  status: RuminationStatus;
  startDeadlineAt: Date | null;
  startedAt: Date | null;
  executionEndsAt: Date | null;
  output: string;
  isCompensation?: boolean;
}

export interface UpgradeChallenge {
  id?: number;
  legacyId: string;
  createdAt: Date;
  title: string;
  status: ChallengeStatus;
  dueAt: Date | null;
  safetyConfirmed: boolean;
  valueConfirmed: boolean;
  legalConfirmed: boolean;
  outcome: string;
  changeReason: string;
}

export type ConstructionType = "focus" | "gym" | "cardio" | "social" | "meal" | "cut" | "night" | "daily_plan" | "resisted_optimization" | "old_backlog";
export type ConstructionSource = "manual" | "penalty" | "delayed";
export type GameSessionStatus = "running" | "awaiting_stop" | "stopped" | "lost_control";
export type RewardCouponType = "three_day_30" | "seven_day_60";

export interface DailyMainTask {
  id?: number;
  legacyId: string;
  dateKey: string;
  createdAt: Date;
  updatedAt: Date;
  title: string;
  completionStandard: string;
  completedAt: Date | null;
  output: string;
  lockedAt: Date | null;
  changeLog: { changedAt: Date; previousTitle: string; previousStandard: string }[];
}

export interface ConstructionRecord {
  id?: number;
  legacyId: string;
  dateKey: string;
  createdAt: Date;
  occurredAt: Date;
  endedAt: Date | null;
  type: ConstructionType;
  source: ConstructionSource;
  sourceId: string | null;
  output: string;
  integrityConfirmed: boolean;
  status: "completed" | "pending_confirmation" | "reversed";
  pointsHalf: number;
  pointsReason: string;
  lockedAt: Date | null;
}

export interface PointLedgerEntry {
  id?: number;
  legacyId: string;
  dateKey: string;
  createdAt: Date;
  amountHalf: number;
  kind: "earn" | "spend" | "reverse";
  sourceType: ConstructionType | "game";
  sourceId: string;
  note: string;
}

export interface GameSession {
  id?: number;
  legacyId: string;
  dateKey: string;
  createdAt: Date;
  source: "points" | "coupon";
  sourceId: string | null;
  minutes: number;
  pointsSpentHalf: number;
  startedAt: Date;
  endsAt: Date;
  stopConfirmDueAt: Date;
  stoppedAt: Date | null;
  status: GameSessionStatus;
}

export interface RewardCoupon {
  id?: number;
  legacyId: string;
  createdAt: Date;
  type: RewardCouponType;
  validFrom: Date;
  expiresAt: Date;
  usedAt: Date | null;
  sourcePeriod: string;
}

export interface DailyReview {
  id?: number;
  legacyId: string;
  dateKey: string;
  createdAt: Date;
  noGiveUpConfirmed: boolean;
  qualifiedDay: boolean;
  nightBoundaryForDate: string | null;
  nightBoundaryConfirmed: boolean;
  mealForDate: string | null;
  mealConfirmed: boolean;
}

export interface RewardMilestone {
  id?: number;
  legacyId: string;
  threshold: 10 | 20;
  unlockedAt: Date;
  title: string;
  budget: string;
  outcome: string;
  completedAt: Date | null;
}

export type AvoidanceViolationType = "tool_optimization" | "repeated_research" | "new_project";
export type AvoidancePenaltyType = "focus_30" | "gym_30" | "close_and_focus" | "focus_60" | "morning_90" | "stop_list";
export type AvoidanceStatus = "pending" | "running" | "review" | "completed" | "failed" | "overdue" | "invalid";
export type AvoidanceTimerType = "optimization" | "research" | "main_focus";
export type ProjectStatus = "parking" | "todo" | "active" | "paused" | "completed" | "abandoned";

export interface AvoidanceEvent {
  id?: number; legacyId: string; dateKey: string; createdAt: Date; discoveredAt: Date;
  primaryType: AvoidanceViolationType; matchedTypes: AvoidanceViolationType[];
  activity: string; intendedTask: string; estimatedMinutes: number; parkedOrClosed: string;
  status: "valid" | "invalid"; correctionReason: string; penaltyId: string;
}

export interface AvoidanceTimer {
  id?: number; legacyId: string; dateKey: string; createdAt: Date; type: AvoidanceTimerType;
  topicKey: string; topic: string; startedAt: Date; stoppedAt: Date | null;
  invalidAt: Date | null; correctionReason: string;
}

export interface AvoidanceDebt {
  id?: number; legacyId: string; dateKey: string; createdAt: Date; sourceEventId: string | null;
  type: AvoidancePenaltyType; requiredSegments: number; completedSegments: number;
  startDeadlineAt: Date | null; dueAt: Date | null; startedAt: Date | null;
  segmentEndsAt: Date | null; status: AvoidanceStatus; outputs: string[];
}

export interface ExecutionPlan {
  id?: number; legacyId: string; createdAt: Date; updatedAt: Date; title: string;
  role: "main" | "support"; status: ProjectStatus; budgetMinutes: number;
  pauseReason: string; resumeCondition: string; reviewAt: Date | null;
  abandonedReason: string; investedCost: string; retainedOutput: string; slotAvailableAt: Date | null;
}

export interface ExecutionChecklistItem {
  id?: number; legacyId: string; planId: string; createdAt: Date; updatedAt: Date;
  title: string; completedAt: Date | null; removedAt: Date | null; changeReason: string;
}

export interface IdeaParkingItem {
  id?: number; legacyId: string; createdAt: Date; title: string; problem: string; context: string;
  expectedBenefit: string; estimatedCost: string; replacesTask: string;
  status: "cooling" | "approved" | "rejected"; approvedAt: Date | null; resistedRewardedAt: Date | null;
}

export interface BacklogMilestone {
  id?: number; legacyId: string; createdAt: Date; projectName: string; whyOld: string;
  completionStandard: string; evidence: string; plannedDate: string;
  completedAt: Date | null; rewardGrantedAt: Date | null;
}

export interface StopList {
  id?: number; legacyId: string; createdAt: Date; dueAt: Date; pausedResearch: string;
  forbiddenProjects: string; sevenDayOutput: string; completedAt: Date | null;
}
