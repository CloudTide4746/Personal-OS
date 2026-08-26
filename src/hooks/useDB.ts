import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
import { getWeekStart } from "../lib/utils";
import type { CbtRecord, HardStartRecord, FocusRecoveryRecord } from "../types";
import type { RuminationRecord, UpgradeChallenge } from "../types";
import type { WeeklyStats } from "../types/stats";

// ── CBT Records ──
export function useCbtRecords() {
  return useLiveQuery(() => db.cbtRecords.orderBy("createdAt").reverse().toArray(), []);
}

export function useCbtRecord(id: number) {
  return useLiveQuery(() => db.cbtRecords.get(id), [id]);
}

// ── Hard Start Records ──
export function useHardStartRecords() {
  return useLiveQuery(() => db.hardStartRecords.orderBy("createdAt").reverse().toArray(), []);
}

// ── Recovery Records ──
export function useRecoveryRecords() {
  return useLiveQuery(() => db.recoveryRecords.orderBy("createdAt").reverse().toArray(), []);
}

// ── Game to Study Records ──
export function useGameToStudyRecords() {
  return useLiveQuery(() => db.gameToStudyRecords.orderBy("createdAt").reverse().toArray(), []);
}

export function useRuminationRecords() {
  return useLiveQuery(() => db.ruminationRecords.orderBy("createdAt").reverse().toArray(), []);
}

export function useUpgradeChallenges() {
  return useLiveQuery(() => db.upgradeChallenges.orderBy("createdAt").reverse().toArray(), []);
}

export function useRuminationRewards() {
  return useLiveQuery(async () => {
    const [mainTasks, construction, ledger, games, coupons, reviews, milestones] = await Promise.all([
      db.dailyMainTasks.toArray(),
      db.constructionRecords.orderBy("createdAt").reverse().toArray(),
      db.pointLedger.orderBy("createdAt").reverse().toArray(),
      db.gameSessions.orderBy("createdAt").reverse().toArray(),
      db.rewardCoupons.orderBy("createdAt").reverse().toArray(),
      db.dailyReviews.toArray(),
      db.rewardMilestones.toArray(),
    ]);
    return { mainTasks, construction, ledger, games, coupons, reviews, milestones };
  }, []);
}

export function useExecutionAvoidance() {
  return useLiveQuery(async () => {
    const [events, timers, debts, plans, checklist, parking, milestones, stopLists] = await Promise.all([
      db.avoidanceEvents.orderBy("createdAt").reverse().toArray(),
      db.avoidanceTimers.orderBy("createdAt").reverse().toArray(),
      db.avoidanceDebts.orderBy("createdAt").reverse().toArray(),
      db.executionPlans.orderBy("createdAt").reverse().toArray(),
      db.executionChecklist.toArray(),
      db.ideaParking.orderBy("createdAt").reverse().toArray(),
      db.backlogMilestones.orderBy("createdAt").reverse().toArray(),
      db.stopLists.orderBy("createdAt").reverse().toArray(),
    ]);
    return { events, timers, debts, plans, checklist, parking, milestones, stopLists };
  }, []);
}

// ── Activity Log ──
export function useActivityLogs() {
  return useLiveQuery(() => db.activityLog.orderBy("createdAt").reverse().toArray(), []);
}

export function useRpgData() {
  return useLiveQuery(async () => {
    const [profile, records] = await Promise.all([
      db.rpgProfiles.get("player"),
      db.rpgRecords.orderBy("createdAt").reverse().toArray(),
    ]);
    return { profile, records };
  }, []);
}

// ── Weekly Stats ──
export function useWeeklyStats(): WeeklyStats {
  return (
    useLiveQuery(async (): Promise<WeeklyStats> => {
      const weekStart = getWeekStart(new Date());

      const [cbtCount, hsCount, recCount, switchCount] = await Promise.all([
        db.cbtRecords.where("createdAt").above(weekStart).count(),
        db.hardStartRecords.where("createdAt").above(weekStart).count(),
        db.recoveryRecords.where("createdAt").above(weekStart).count(),
        db.gameToStudyRecords.where("createdAt").above(weekStart).count(),
      ]);

      // Streak: consecutive days going backwards with any activity
      const allDates = new Set<string>();

      const cbtRecs = await db.cbtRecords.toArray();
      const hsRecs = await db.hardStartRecords.toArray();
      const recRecs = await db.recoveryRecords.toArray();
      const logs = await db.activityLog.toArray();

      for (const r of cbtRecs) allDates.add(r.createdAt.toDateString());
      for (const r of hsRecs) allDates.add(r.createdAt.toDateString());
      for (const r of recRecs) allDates.add(r.createdAt.toDateString());
      for (const l of logs) allDates.add(l.createdAt.toDateString());

      let streak = 0;
      const today = new Date().toDateString();
      if (allDates.has(today)) streak = 1;

      const check = new Date();
      check.setDate(check.getDate() - 1);
      while (allDates.has(check.toDateString())) {
        streak++;
        check.setDate(check.getDate() - 1);
      }

      return { cbtCount, switchCount, hardStartCount: hsCount, recoveryCount: recCount, streak };
    }, []) ?? { cbtCount: 0, switchCount: 0, hardStartCount: 0, recoveryCount: 0, streak: 0 }
  );
}

// ── Last used date per tool ──
export function useLastUsed(): Record<string, Date | null> {
  return (
    useLiveQuery(async () => {
      const [cbtLast, hsLast, recLast, switchLast] = await Promise.all([
        db.cbtRecords.orderBy("createdAt").last(),
        db.hardStartRecords.orderBy("createdAt").last(),
        db.recoveryRecords.orderBy("createdAt").last(),
        db.gameToStudyRecords.orderBy("createdAt").last(),
      ]);

      return {
        cbt: cbtLast?.createdAt ?? null,
        hardStart: hsLast?.createdAt ?? null,
        recovery: recLast?.createdAt ?? null,
        switch: switchLast?.createdAt ?? null,
      };
    }, []) ?? { cbt: null, hardStart: null, recovery: null, switch: null }
  );
}

// ── Re-export types ──
export type { CbtRecord, HardStartRecord, FocusRecoveryRecord, RuminationRecord, UpgradeChallenge };
