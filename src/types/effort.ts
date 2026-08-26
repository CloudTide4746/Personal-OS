// ── 有效投入测评系统 ──
// 严格区分：计时时长 / 实际投入 / 深度投入 / 可验证产出

export type EffortCategory =
  | "main_tech"
  | "course"
  | "interview"
  | "fitness"
  | "social"
  | "maintenance"
  | "other";

export type EffortCompletion = "completed" | "partial" | "unfinished" | "abandoned";

export type DistractionType =
  | "short_video"
  | "game"
  | "chat"
  | "browsing"
  | "system_opt"
  | "zoning_out"
  | "unrelated_task";

/** 疑似中断（失焦）或疑似挂机（无操作） */
export type InterruptionKind = "blur" | "idle";
/** 用户返回后的自述 */
export type InterruptionAnswer = "working" | "away" | "partial";

export type EffortIntegrity = "clean" | "suspect_idle" | "confirmed_away";

export interface EffortDistraction {
  id: string;
  at: Date;
  type: DistractionType;
  minutes: number;
  returned: boolean;
}

export interface EffortInterruption {
  id: string;
  kind: InterruptionKind;
  detectedAt: Date;
  durationSec: number;
  answer: InterruptionAnswer | null;
  /** 依据自述扣除的秒数 */
  deductedSec: number;
}

/** 连续专注片段，用于深度投入判定 */
export interface EffortSegment {
  startedAt: Date;
  endedAt: Date;
}

export interface EffortEdit {
  at: Date;
  field: string;
  from: string;
  to: string;
  reason: string;
}

export interface EffortTask {
  id?: number;
  legacyId: string;
  dateKey: string;
  createdAt: Date;

  // ── 开始前必填 ──
  category: EffortCategory;
  title: string;
  standard: string;
  plannedMinutes: number;
  planItemId: string | null;

  // ── 计时 ──
  startedAt: Date;
  endedAt: Date | null;
  status: "running" | "finished";
  totalSec: number;
  pausedSec: number;
  distractions: EffortDistraction[];
  interruptions: EffortInterruption[];
  segments: EffortSegment[];

  // ── 复盘 ──
  completion: EffortCompletion | null;
  output: string;
  focusScore: number | null;
  stuckAt: string;
  excluded: string;
  nextStep: string;
  overrunReason: string;

  // ── 反作弊 / 完整性 ──
  integrity: EffortIntegrity;
  isBackfill: boolean;
  longRunChecks: number;
  edits: EffortEdit[];
  deletedAt: Date | null;
  deleteReason: string;

  // ── 计算结果快照 ──
  distractionSec: number;
  awaySec: number;
  actualSec: number;
  effectiveSec: number;
  deepSec: number;
}

export type UnlockRule = "one_task" | "sixty_min" | "all_plan";

export interface EffortPlanItem {
  id: string;
  title: string;
  standard: string;
  category: EffortCategory;
  doneAt: Date | null;
}

export interface EffortDayPlan {
  id?: number;
  dateKey: string;
  createdAt: Date;
  updatedAt: Date;
  /** 是否为计划执行日（用于稳定率分母） */
  planned: boolean;
  items: EffortPlanItem[];
  unlockRule: UnlockRule;
  tomorrowTop: string;
  edits: EffortEdit[];
}

export type EffortPointReason =
  | "effective_60"
  | "main_task"
  | "streak_7"
  | "social"
  | "workout"
  | "redeem";

export interface EffortPointEntry {
  id?: number;
  legacyId: string;
  dateKey: string;
  createdAt: Date;
  /** 正数为获得，负数为消耗 */
  amount: number;
  kind: "earn" | "spend";
  reason: EffortPointReason;
  sourceId: string;
  note: string;
}

export type RedeemItem = "game_30" | "game_60" | "movie" | "free_time" | "outing";

export interface EffortRedemption {
  id?: number;
  legacyId: string;
  dateKey: string;
  createdAt: Date;
  item: RedeemItem;
  cost: number;
}
