import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
import {
  MAINTENANCE_DAILY_CAP_MIN,
  MIN_DAILY_EFFECTIVE_MIN,
  checkOutput,
  currentStreak,
  dateKeyOf,
  dayMetrics,
  isMainline,
  newId,
} from "../lib/effort";
import type { EffortDayPlan, EffortPointEntry, EffortTask, UnlockRule } from "../types/effort";

export interface EffortData {
  tasks: EffortTask[];
  plans: EffortDayPlan[];
  points: EffortPointEntry[];
  redemptions: import("../types/effort").EffortRedemption[];
}

export async function addEffortTask(task: EffortTask): Promise<void> {
  await db.effortTasks.add(task);
  await syncPoints(task.dateKey);
}

export function useEffortData(): EffortData | undefined {
  return useLiveQuery(async () => {
    const [tasks, plans, points, redemptions] = await Promise.all([
      db.effortTasks.orderBy("createdAt").reverse().toArray(),
      db.effortDayPlans.orderBy("dateKey").reverse().toArray(),
      db.effortPoints.orderBy("createdAt").reverse().toArray(),
      db.effortRedemptions.orderBy("createdAt").reverse().toArray(),
    ]);
    return { tasks, plans, points, redemptions };
  }, []);
}

// ── 日计划 ──

export async function ensureDayPlan(dateKey = dateKeyOf()): Promise<EffortDayPlan> {
  const existing = await db.effortDayPlans.where("dateKey").equals(dateKey).first();
  if (existing) return existing;
  const now = new Date();
  const plan: EffortDayPlan = {
    dateKey,
    createdAt: now,
    updatedAt: now,
    planned: true,
    items: [],
    unlockRule: "one_task",
    tomorrowTop: "",
    edits: [],
  };
  const id = await db.effortDayPlans.add(plan);
  return { ...plan, id };
}

export async function addPlanItem(
  dateKey: string,
  item: { title: string; standard: string; category: EffortTask["category"] },
): Promise<void> {
  const plan = await ensureDayPlan(dateKey);
  if (plan.items.length >= 3) return;
  await db.effortDayPlans.update(plan.id!, {
    items: [...plan.items, { id: newId(), doneAt: null, ...item }],
    updatedAt: new Date(),
  });
}

export async function removePlanItem(dateKey: string, itemId: string, reason: string): Promise<void> {
  const plan = await ensureDayPlan(dateKey);
  const target = plan.items.find((i) => i.id === itemId);
  if (!target) return;
  await db.effortDayPlans.update(plan.id!, {
    items: plan.items.filter((i) => i.id !== itemId),
    edits: [
      ...plan.edits,
      { at: new Date(), field: "items", from: target.title, to: "（已移除）", reason },
    ],
    updatedAt: new Date(),
  });
}

export async function setUnlockRule(dateKey: string, unlockRule: UnlockRule): Promise<void> {
  const plan = await ensureDayPlan(dateKey);
  await db.effortDayPlans.update(plan.id!, { unlockRule, updatedAt: new Date() });
}

export async function setPlannedDay(dateKey: string, planned: boolean): Promise<void> {
  const plan = await ensureDayPlan(dateKey);
  await db.effortDayPlans.update(plan.id!, { planned, updatedAt: new Date() });
}

export async function setTomorrowTop(dateKey: string, tomorrowTop: string): Promise<void> {
  const plan = await ensureDayPlan(dateKey);
  await db.effortDayPlans.update(plan.id!, { tomorrowTop, updatedAt: new Date() });
}

// ── 积分发放（幂等） ──

async function alreadyAwarded(sourceId: string): Promise<boolean> {
  const hit = await db.effortPoints.where("sourceId").equals(sourceId).first();
  return Boolean(hit);
}

async function award(entry: Omit<EffortPointEntry, "id" | "legacyId" | "createdAt">): Promise<void> {
  if (await alreadyAwarded(entry.sourceId)) return;
  await db.effortPoints.add({ ...entry, legacyId: newId(), createdAt: new Date() });
}

/**
 * 重算某天的积分入账。系统维护超过 20 分钟后当天不再增加任何积分。
 * 幂等：同一 sourceId 不会重复入账。
 */
export async function syncPoints(dateKey: string): Promise<void> {
  const [tasks, plans] = await Promise.all([
    db.effortTasks.toArray(),
    db.effortDayPlans.toArray(),
  ]);
  const plan = plans.find((p) => p.dateKey === dateKey);
  const m = dayMetrics(tasks, dateKey, plan);

  // 系统维护超限 → 当天封禁积分
  if (m.maintenanceMin > MAINTENANCE_DAILY_CAP_MIN) return;

  // 60 分钟主线有效投入 = 1 积分
  const entitled = Math.floor(m.mainEffectiveMin / MIN_DAILY_EFFECTIVE_MIN);
  for (let i = 1; i <= entitled; i += 1) {
    await award({
      dateKey,
      amount: 1,
      kind: "earn",
      reason: "effective_60",
      sourceId: `eff60-${dateKey}-${i}`,
      note: `第 ${i} 个 60 分钟主线有效投入`,
    });
  }

  // 完成一个主线任务 = 2 积分（仅限当日 1-3 个主线计划项）
  for (const item of plan?.items ?? []) {
    if (!item.doneAt) continue;
    await award({
      dateKey,
      amount: 2,
      kind: "earn",
      reason: "main_task",
      sourceId: `plan-${item.id}`,
      note: item.title,
    });
  }

  // 社交行动 / 训练 = 2 积分，需完成且有可验证产出
  const dayTasks = tasks.filter(
    (t) => t.dateKey === dateKey && !t.deletedAt && t.status === "finished",
  );
  for (const t of dayTasks) {
    if (t.completion !== "completed" || !checkOutput(t.output).ok) continue;
    if (t.category === "social") {
      await award({
        dateKey,
        amount: 2,
        kind: "earn",
        reason: "social",
        sourceId: `social-${t.legacyId}`,
        note: t.title,
      });
    }
    if (t.category === "fitness") {
      await award({
        dateKey,
        amount: 2,
        kind: "earn",
        reason: "workout",
        sourceId: `workout-${t.legacyId}`,
        note: t.title,
      });
    }
  }

  // 连续 7 天完成最低任务 = 额外 5 积分
  const streak = currentStreak(tasks, plans, dateKey);
  if (streak > 0 && streak % 7 === 0) {
    await award({
      dateKey,
      amount: 5,
      kind: "earn",
      reason: "streak_7",
      sourceId: `streak-${streak}-${dateKey}`,
      note: `连续 ${streak} 天完成最低主线`,
    });
  }
}

export async function markPlanItemDone(dateKey: string, itemId: string): Promise<void> {
  const plan = await ensureDayPlan(dateKey);
  await db.effortDayPlans.update(plan.id!, {
    items: plan.items.map((i) => (i.id === itemId ? { ...i, doneAt: i.doneAt ? null : new Date() } : i)),
    updatedAt: new Date(),
  });
  await syncPoints(dateKey);
}

export { isMainline };
