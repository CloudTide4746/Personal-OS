import type {
  DistractionType,
  EffortCategory,
  EffortCompletion,
  EffortDayPlan,
  EffortPointEntry,
  EffortRedemption,
  EffortTask,
  RedeemItem,
  UnlockRule,
} from "../types/effort";

// ── 常量 ──

/** 主线分类：只有这些计入主线投入与深度投入 */
export const MAINLINE_CATEGORIES: EffortCategory[] = ["main_tech", "course", "interview"];

/** 系统维护每日上限（分钟） */
export const MAINTENANCE_DAILY_CAP_MIN = 20;
/** 深度投入的最小连续专注（秒） */
export const DEEP_MIN_SEC = 25 * 60;
/** 单次深度工作建议上限（分钟） */
export const MAX_RECOMMENDED_MIN = 90;
/** 连续计时强制状态检查阈值（秒） */
export const LONG_RUN_CHECK_SEC = 120 * 60;
/** 失焦多久标记疑似中断（秒） */
export const BLUR_SUSPECT_SEC = 3 * 60;
/** 无操作多久标记疑似挂机（秒） */
export const IDLE_SUSPECT_SEC = 10 * 60;
/** 评分中"有效投入时间"满分对应的主线分钟数 */
export const SCORE_TARGET_MIN = 180;
/** 最低主线标准：达成即算稳定日（分钟） */
export const MIN_DAILY_EFFECTIVE_MIN = 60;

export const CATEGORY_LABELS: Record<EffortCategory, string> = {
  main_tech: "主线技术项目",
  course: "课程学习",
  interview: "面试准备",
  fitness: "健身",
  social: "社交行动",
  maintenance: "系统维护",
  other: "其他",
};

export const COMPLETION_LABELS: Record<EffortCompletion, string> = {
  completed: "完成",
  partial: "部分完成",
  unfinished: "未完成",
  abandoned: "放弃",
};

export const DISTRACTION_LABELS: Record<DistractionType, string> = {
  short_video: "刷短视频",
  game: "打开游戏",
  chat: "无关聊天",
  browsing: "浏览无关网页",
  system_opt: "优化管理系统",
  zoning_out: "长时间发呆",
  unrelated_task: "处理无关的事",
};

export const FOCUS_SCORE_LABELS: Record<number, string> = {
  1: "绝大部分时间在逃避",
  2: "多次分心，产出很少",
  3: "基本完成任务",
  4: "持续专注，产出明确",
  5: "高度专注，完成或超额完成",
};

export const PLANNED_MINUTE_OPTIONS = [25, 45, 60, 90];

export const UNLOCK_RULE_LABELS: Record<UnlockRule, string> = {
  one_task: "完成 1 个主线任务",
  sixty_min: "完成 60 分钟主线有效投入",
  all_plan: "完成全部主线任务",
};

export const REDEEM_ITEMS: { item: RedeemItem; label: string; cost: number; isGame: boolean }[] = [
  { item: "game_30", label: "30 分钟游戏", cost: 2, isGame: true },
  { item: "game_60", label: "60 分钟游戏", cost: 4, isGame: true },
  { item: "movie", label: "看电影", cost: 5, isGame: false },
  { item: "free_time", label: "自由娱乐时间", cost: 3, isGame: false },
  { item: "outing", label: "一次计划内外出", cost: 6, isGame: false },
];

export const POINT_REASON_LABELS: Record<string, string> = {
  effective_60: "60 分钟主线有效投入",
  main_task: "完成主线任务",
  streak_7: "连续 7 天完成最低任务",
  social: "现实社交行动",
  workout: "完成一次训练",
  redeem: "兑换消耗",
};

// ── 基础工具 ──

export function dateKeyOf(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + deltaDays);
  return dateKeyOf(date);
}

/** 生成最近 n 天的 dateKey，从最早到今天 */
export function recentDateKeys(days: number, endKey = dateKeyOf()): string[] {
  return Array.from({ length: days }, (_, i) => shiftDateKey(endKey, -(days - 1 - i)));
}

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function minutes(sec: number): number {
  return Math.round(sec / 60);
}

export function formatDuration(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function isMainline(category: EffortCategory): boolean {
  return MAINLINE_CATEGORIES.includes(category);
}

export function isLiveTask(task: EffortTask): boolean {
  return !task.deletedAt;
}

// ── 任务描述校验（禁止模糊任务开始计时） ──

const VAGUE_PATTERNS = [
  /^学+[a-zA-Z一-龥]{0,6}$/,
  /^写代码$/,
  /^看书$/,
  /^提升自己$/,
  /^做项目$/,
  /^学习$/,
  /^复习$/,
  /^敲代码$/,
  /^搞一下/,
  /^随便/,
];

const CONCRETE_HINTS = /[0-9一二三四五六七八九十]|完成|修复|实现|提交|复盘|订正|通过|重构|部署|调试|写完|录入|整理出|输出|跑通|训练|组/;

export interface TitleCheck {
  ok: boolean;
  reason: string;
}

/** 任务必须具体可验证 */
export function checkTaskTitle(title: string): TitleCheck {
  const value = title.trim();
  if (value.length < 6) {
    return { ok: false, reason: "任务描述过短。请写成可验证的动作，例如「完成用户登录接口」。" };
  }
  if (VAGUE_PATTERNS.some((re) => re.test(value))) {
    return { ok: false, reason: "任务描述过于模糊。请改写为可验证任务，例如「修复 JWT 配置读取问题」。" };
  }
  if (!CONCRETE_HINTS.test(value)) {
    return {
      ok: false,
      reason: "看不出完成后可验证什么。请加上具体对象或数量，例如「完成链表反转 5 道题」。",
    };
  }
  return { ok: true, reason: "" };
}

const WEAK_OUTPUT = [
  /^学了很多/,
  /^大概理解/,
  /^状态不错/,
  /^看了一些资料/,
  /^有收获/,
  /^还行/,
  /^太难了/,
];

/** 产出必须可验证 */
export function checkOutput(output: string): TitleCheck {
  const value = output.trim();
  if (value.length < 5) {
    return { ok: false, reason: "产出需要可验证，例如 commit ID、通过的测试、完成的题目数量。" };
  }
  if (WEAK_OUTPUT.some((re) => re.test(value))) {
    return { ok: false, reason: "「学了很多 / 大概理解了」不算产出。请写出具体可检查的结果。" };
  }
  return { ok: true, reason: "" };
}

/** 失败任务是否给出了可复用信息 */
export function hasFailureValue(task: Pick<EffortTask, "stuckAt" | "excluded" | "nextStep">): boolean {
  return (
    task.stuckAt.trim().length >= 4 &&
    task.excluded.trim().length >= 4 &&
    task.nextStep.trim().length >= 4
  );
}

// ── 核心计算 ──

/** 分心总秒数 */
export function distractionSecOf(task: EffortTask): number {
  return task.distractions.reduce((sum, d) => sum + Math.max(0, d.minutes) * 60, 0);
}

/** 自动检测中断里被自述为"离开"的秒数 */
export function awaySecOf(task: EffortTask): number {
  return task.interruptions.reduce((sum, i) => sum + Math.max(0, i.deductedSec), 0);
}

/** 实际投入时间 = 总计时 - 暂停 - 分心 - 离开 */
export function actualSecOf(task: EffortTask): number {
  const gross = task.totalSec - task.pausedSec - distractionSecOf(task) - awaySecOf(task);
  return Math.max(0, gross);
}

/** 完成情况对应的有效投入系数 */
export function effectiveFactor(task: EffortTask): number {
  if (task.integrity === "confirmed_away") return 0;
  const hasOutput = checkOutput(task.output).ok;
  switch (task.completion) {
    case "completed":
      return 1;
    case "partial":
      return 0.7;
    case "unfinished":
      if (hasOutput && hasFailureValue(task)) return 0.4;
      return 0.2;
    case "abandoned":
      if (hasOutput && hasFailureValue(task)) return 0.4;
      return 0;
    default:
      return 0;
  }
}

/** 有效投入时间（秒） */
export function effectiveSecOf(task: EffortTask): number {
  return Math.round(actualSecOf(task) * effectiveFactor(task));
}

/**
 * 深度投入时间（秒）。同时满足：
 * 连续专注 ≥ 25 分钟 / 无严重分心打断 / 主线分类 / 有可验证产出 / 非补录
 */
export function deepSecOf(task: EffortTask): number {
  if (task.isBackfill) return 0;
  if (task.integrity !== "clean") return 0;
  if (!isMainline(task.category)) return 0;
  if (!checkOutput(task.output).ok) return 0;
  if (task.completion !== "completed" && task.completion !== "partial") return 0;

  return task.segments.reduce((sum, seg) => {
    const sec = Math.floor((new Date(seg.endedAt).getTime() - new Date(seg.startedAt).getTime()) / 1000);
    return sec >= DEEP_MIN_SEC ? sum + sec : sum;
  }, 0);
}

/** 保存任务前重算全部派生字段 */
export function withMetrics(task: EffortTask): EffortTask {
  const distractionSec = distractionSecOf(task);
  const awaySec = awaySecOf(task);
  const base = { ...task, distractionSec, awaySec };
  const actualSec = actualSecOf(base);
  const effectiveSec = effectiveSecOf(base);
  const deepSec = deepSecOf(base);
  return { ...base, actualSec, effectiveSec, deepSec };
}

// ── 日聚合 ──

export interface DayMetrics {
  dateKey: string;
  /** 主线实际投入（分钟） */
  mainActualMin: number;
  /** 主线有效投入（分钟） */
  mainEffectiveMin: number;
  /** 深度投入（分钟） */
  deepMin: number;
  /** 全部分类的有效投入（分钟） */
  allEffectiveMin: number;
  completedCount: number;
  unfinishedCount: number;
  distractionMin: number;
  maintenanceMin: number;
  maintenanceOverCap: boolean;
  taskCount: number;
  withOutputCount: number;
  reviewCompleteCount: number;
  totalTimedMin: number;
  pausedMin: number;
  topOutput: string;
  /** 是否达成当日最低主线标准 */
  metMinimum: boolean;
  score: number;
}

function reviewComplete(task: EffortTask): boolean {
  if (!task.completion) return false;
  if (!task.focusScore) return false;
  if (!checkOutput(task.output).ok) {
    return hasFailureValue(task);
  }
  return true;
}

export function dayMetrics(tasks: EffortTask[], dateKey: string, plan?: EffortDayPlan): DayMetrics {
  const dayTasks = tasks.filter((t) => t.dateKey === dateKey && isLiveTask(t) && t.status === "finished");
  const main = dayTasks.filter((t) => isMainline(t.category));
  const maintenance = dayTasks.filter((t) => t.category === "maintenance");

  const mainActualMin = minutes(main.reduce((s, t) => s + t.actualSec, 0));
  const mainEffectiveMin = minutes(main.reduce((s, t) => s + t.effectiveSec, 0));
  const deepMin = minutes(dayTasks.reduce((s, t) => s + t.deepSec, 0));
  const allEffectiveMin = minutes(
    dayTasks.filter((t) => t.category !== "maintenance").reduce((s, t) => s + t.effectiveSec, 0),
  );
  const maintenanceMin = minutes(maintenance.reduce((s, t) => s + t.actualSec, 0));
  const distractionMin = minutes(dayTasks.reduce((s, t) => s + t.distractionSec, 0));
  const totalTimedMin = minutes(dayTasks.reduce((s, t) => s + t.totalSec, 0));
  const pausedMin = minutes(dayTasks.reduce((s, t) => s + t.pausedSec, 0));

  const completedCount = dayTasks.filter((t) => t.completion === "completed").length;
  const unfinishedCount = dayTasks.filter(
    (t) => t.completion === "unfinished" || t.completion === "abandoned",
  ).length;
  const withOutputCount = dayTasks.filter((t) => checkOutput(t.output).ok).length;
  const reviewCompleteCount = dayTasks.filter(reviewComplete).length;

  const topOutput =
    [...main]
      .filter((t) => checkOutput(t.output).ok)
      .sort((a, b) => b.effectiveSec - a.effectiveSec)[0]?.output ?? "";

  const planDone = plan?.items.some((i) => i.doneAt) ?? false;
  const metMinimum = planDone || mainEffectiveMin >= MIN_DAILY_EFFECTIVE_MIN;

  const metrics: Omit<DayMetrics, "score"> = {
    dateKey,
    mainActualMin,
    mainEffectiveMin,
    deepMin,
    allEffectiveMin,
    completedCount,
    unfinishedCount,
    distractionMin,
    maintenanceMin,
    maintenanceOverCap: maintenanceMin > MAINTENANCE_DAILY_CAP_MIN,
    taskCount: dayTasks.length,
    withOutputCount,
    reviewCompleteCount,
    totalTimedMin,
    pausedMin,
    topOutput,
    metMinimum,
  };

  return { ...metrics, score: qualityScore(metrics) };
}

/**
 * 投入质量评分 0-100。
 * 有效投入 30% / 完成率 30% / 可验证产出 25% / 分心控制 10% / 复盘完整度 5%
 */
export function qualityScore(m: Omit<DayMetrics, "score">): number {
  if (m.taskCount === 0) return 0;

  const timeScore = Math.min(1, m.mainEffectiveMin / SCORE_TARGET_MIN) * 30;
  const doneScore = (m.completedCount / m.taskCount) * 30;
  const outputScore = (m.withOutputCount / m.taskCount) * 25;
  const focusRatio = m.totalTimedMin > 0 ? 1 - m.distractionMin / m.totalTimedMin : 1;
  const focusScore = Math.max(0, Math.min(1, focusRatio)) * 10;
  const reviewScore = (m.reviewCompleteCount / m.taskCount) * 5;

  let score = Math.round(timeScore + doneScore + outputScore + focusScore + reviewScore);

  // ── 上限约束 ──
  if (m.withOutputCount === 0) score = Math.min(score, 50);
  if (m.mainActualMin === 0) score = Math.min(score, 40);
  if (m.maintenanceMin > m.mainActualMin) score = Math.min(score, 30);

  return Math.max(0, Math.min(100, score));
}

// ── 区间聚合 ──

export interface RangeStats {
  days: DayMetrics[];
  effectiveTotalMin: number;
  effectiveAvgMin: number;
  completionRate: number;
  deepSessions: number;
  maintenanceRatio: number;
  longestStableStreak: number;
  stabilityRate: number;
  plannedDays: number;
  achievedDays: number;
  categoryMix: { category: EffortCategory; min: number }[];
  distractionMix: { type: DistractionType; min: number }[];
}

export function rangeStats(
  tasks: EffortTask[],
  plans: EffortDayPlan[],
  days: number,
  endKey = dateKeyOf(),
): RangeStats {
  const keys = recentDateKeys(days, endKey);
  const planMap = new Map(plans.map((p) => [p.dateKey, p]));
  const metrics = keys.map((key) => dayMetrics(tasks, key, planMap.get(key)));

  const effectiveTotalMin = metrics.reduce((s, d) => s + d.mainEffectiveMin, 0);
  const inWindow = tasks.filter(
    (t) => keys.includes(t.dateKey) && isLiveTask(t) && t.status === "finished",
  );
  const finishedCount = inWindow.length;
  const completedCount = inWindow.filter((t) => t.completion === "completed").length;

  const deepSessions = inWindow.filter((t) => t.deepSec >= DEEP_MIN_SEC).length;
  const maintenanceMin = metrics.reduce((s, d) => s + d.maintenanceMin, 0);
  const mainMin = metrics.reduce((s, d) => s + d.mainActualMin, 0);

  // 稳定率：实际完成主线最低任务的天数 ÷ 计划执行天数
  const plannedKeys = keys.filter((k) => planMap.get(k)?.planned);
  const achievedDays = plannedKeys.filter(
    (k) => metrics.find((m) => m.dateKey === k)?.metMinimum,
  ).length;
  const stabilityRate = plannedKeys.length ? achievedDays / plannedKeys.length : 0;

  let streak = 0;
  let longestStableStreak = 0;
  for (const m of metrics) {
    if (m.metMinimum) {
      streak += 1;
      longestStableStreak = Math.max(longestStableStreak, streak);
    } else {
      streak = 0;
    }
  }

  const catTotals = new Map<EffortCategory, number>();
  for (const t of inWindow) {
    catTotals.set(t.category, (catTotals.get(t.category) ?? 0) + minutes(t.actualSec));
  }
  const distTotals = new Map<DistractionType, number>();
  for (const t of inWindow) {
    for (const d of t.distractions) {
      distTotals.set(d.type, (distTotals.get(d.type) ?? 0) + Math.max(0, d.minutes));
    }
  }

  return {
    days: metrics,
    effectiveTotalMin,
    effectiveAvgMin: Math.round(effectiveTotalMin / days),
    completionRate: finishedCount ? completedCount / finishedCount : 0,
    deepSessions,
    maintenanceRatio: mainMin + maintenanceMin ? maintenanceMin / (mainMin + maintenanceMin) : 0,
    longestStableStreak,
    stabilityRate,
    plannedDays: plannedKeys.length,
    achievedDays,
    categoryMix: [...catTotals.entries()]
      .map(([category, min]) => ({ category, min }))
      .sort((a, b) => b.min - a.min),
    distractionMix: [...distTotals.entries()]
      .map(([type, min]) => ({ type, min }))
      .sort((a, b) => b.min - a.min),
  };
}

export function stabilityLabel(rate: number): { label: string; variant: string } {
  const pct = rate * 100;
  if (pct >= 85) return { label: "稳定", variant: "go" };
  if (pct >= 70) return { label: "基本可持续", variant: "solvable" };
  if (pct >= 50) return { label: "波动明显", variant: "stuck" };
  return { label: "系统没有真正执行", variant: "stop" };
}

/** 连续达成最低主线的天数（含今天） */
export function currentStreak(tasks: EffortTask[], plans: EffortDayPlan[], endKey = dateKeyOf()): number {
  const planMap = new Map(plans.map((p) => [p.dateKey, p]));
  let streak = 0;
  let key = endKey;
  for (let i = 0; i < 400; i += 1) {
    if (!dayMetrics(tasks, key, planMap.get(key)).metMinimum) break;
    streak += 1;
    key = shiftDateKey(key, -1);
  }
  return streak;
}

// ── 积分 ──

export function pointBalance(entries: EffortPointEntry[]): number {
  return entries.reduce((sum, e) => sum + e.amount, 0);
}

export function gameRedeemedToday(redemptions: EffortRedemption[], dateKey: string): boolean {
  const gameItems = REDEEM_ITEMS.filter((r) => r.isGame).map((r) => r.item);
  return redemptions.some((r) => r.dateKey === dateKey && gameItems.includes(r.item));
}

/** 娱乐是否已解锁 */
export function entertainmentUnlocked(plan: EffortDayPlan | undefined, m: DayMetrics): boolean {
  if (!plan || plan.items.length === 0) return false;
  switch (plan.unlockRule) {
    case "one_task":
      return plan.items.some((i) => i.doneAt);
    case "sixty_min":
      return m.mainEffectiveMin >= MIN_DAILY_EFFECTIVE_MIN;
    case "all_plan":
      return plan.items.every((i) => i.doneAt);
    default:
      return false;
  }
}

/** 每日结束总结，客观陈述 */
export function dailySummary(m: DayMetrics, stats: RangeStats, plan?: EffortDayPlan): string {
  const parts: string[] = [];
  parts.push(
    `今日计时 ${m.totalTimedMin} 分钟，有效投入 ${m.mainEffectiveMin} 分钟，完成 ${m.completedCount} 个任务，未完成 ${m.unfinishedCount} 个。`,
  );
  if (m.deepMin > 0) parts.push(`深度投入 ${m.deepMin} 分钟。`);

  const topDistraction = stats.distractionMix[0];
  if (m.distractionMin > 0 && topDistraction) {
    parts.push(`最大损耗来自${DISTRACTION_LABELS[topDistraction.type]}，共 ${m.distractionMin} 分钟。`);
  } else {
    parts.push("今日没有记录分心。");
  }

  if (m.maintenanceMin > 0) {
    parts.push(
      m.maintenanceOverCap
        ? `系统维护耗时 ${m.maintenanceMin} 分钟，超过 ${MAINTENANCE_DAILY_CAP_MIN} 分钟上限。`
        : `系统维护耗时 ${m.maintenanceMin} 分钟。`,
    );
  }

  const tomorrow = plan?.tomorrowTop?.trim();
  if (tomorrow) parts.push(`明日优先完成${tomorrow}。`);

  return parts.join("");
}

