import Dexie, { type EntityTable } from "dexie";
import type { CbtRecord } from "../types/cbt";
import type { HardStartRecord } from "../types/hard-start";
import type { FocusRecoveryRecord } from "../types/focus-recovery";
import type { GameToStudyRecord } from "../types/game-to-study";
import type { ActivityLogEntry } from "../types/stats";
import type {
  ConstructionRecord, DailyMainTask, DailyReview, GameSession, PointLedgerEntry,
  RewardCoupon, RewardMilestone, RuminationRecord, UpgradeChallenge,
  AvoidanceEvent, AvoidanceTimer, AvoidanceDebt, ExecutionPlan, ExecutionChecklistItem,
  IdeaParkingItem, BacklogMilestone, StopList,
} from "../types/rumination";
import type {
  EffortTask, EffortDayPlan, EffortPointEntry, EffortRedemption,
} from "../types/effort";
import type { RpgProfile, RpgRecord } from "../types/rpg";
import type { LifeRecord, LifeSetting } from "../types/life";
import type { QuickTodo } from "../types/quick-tools";

export class WorkbenchDB extends Dexie {
  cbtRecords!: EntityTable<CbtRecord, "id">;
  hardStartRecords!: EntityTable<HardStartRecord, "id">;
  recoveryRecords!: EntityTable<FocusRecoveryRecord, "id">;
  gameToStudyRecords!: EntityTable<GameToStudyRecord, "id">;
  activityLog!: EntityTable<ActivityLogEntry, "id">;
  ruminationRecords!: EntityTable<RuminationRecord, "id">;
  upgradeChallenges!: EntityTable<UpgradeChallenge, "id">;
  dailyMainTasks!: EntityTable<DailyMainTask, "id">;
  constructionRecords!: EntityTable<ConstructionRecord, "id">;
  pointLedger!: EntityTable<PointLedgerEntry, "id">;
  gameSessions!: EntityTable<GameSession, "id">;
  rewardCoupons!: EntityTable<RewardCoupon, "id">;
  dailyReviews!: EntityTable<DailyReview, "id">;
  rewardMilestones!: EntityTable<RewardMilestone, "id">;
  avoidanceEvents!: EntityTable<AvoidanceEvent, "id">;
  avoidanceTimers!: EntityTable<AvoidanceTimer, "id">;
  avoidanceDebts!: EntityTable<AvoidanceDebt, "id">;
  executionPlans!: EntityTable<ExecutionPlan, "id">;
  executionChecklist!: EntityTable<ExecutionChecklistItem, "id">;
  ideaParking!: EntityTable<IdeaParkingItem, "id">;
  backlogMilestones!: EntityTable<BacklogMilestone, "id">;
  stopLists!: EntityTable<StopList, "id">;
  effortTasks!: EntityTable<EffortTask, "id">;
  effortDayPlans!: EntityTable<EffortDayPlan, "id">;
  effortPoints!: EntityTable<EffortPointEntry, "id">;
  effortRedemptions!: EntityTable<EffortRedemption, "id">;
  rpgProfiles!: EntityTable<RpgProfile, "id">;
  rpgRecords!: EntityTable<RpgRecord, "id">;
  lifeRecords!: EntityTable<LifeRecord, "id">;
  lifeSettings!: EntityTable<LifeSetting, "key">;
  quickTodos!: EntityTable<QuickTodo, "id">;

  constructor() {
    super("workbench");
    this.version(1).stores({
      cbtRecords: "++id, legacyId, createdAt, problemType",
      hardStartRecords: "++id, legacyId, createdAt, verdict",
      recoveryRecords: "++id, legacyId, createdAt, verdict",
      activityLog: "++id, tool, event, createdAt",
    });
    this.version(2).stores({
      cbtRecords: "++id, legacyId, createdAt, problemType",
      hardStartRecords: "++id, legacyId, createdAt, verdict",
      recoveryRecords: "++id, legacyId, createdAt, verdict",
      gameToStudyRecords: "++id, legacyId, createdAt",
      activityLog: "++id, tool, event, createdAt",
    });
    this.version(3).stores({
      cbtRecords: "++id, legacyId, createdAt, problemType",
      hardStartRecords: "++id, legacyId, createdAt, verdict",
      recoveryRecords: "++id, legacyId, createdAt, verdict",
      gameToStudyRecords: "++id, legacyId, createdAt",
      activityLog: "++id, tool, event, createdAt",
      ruminationRecords: "++id, legacyId, createdAt, kind, status",
      upgradeChallenges: "++id, legacyId, createdAt, status, dueAt",
    });
    this.version(4).stores({
      cbtRecords: "++id, legacyId, createdAt, problemType",
      hardStartRecords: "++id, legacyId, createdAt, verdict",
      recoveryRecords: "++id, legacyId, createdAt, verdict",
      gameToStudyRecords: "++id, legacyId, createdAt",
      activityLog: "++id, tool, event, createdAt",
      ruminationRecords: "++id, legacyId, createdAt, kind, status",
      upgradeChallenges: "++id, legacyId, createdAt, status, dueAt",
      dailyMainTasks: "++id, &dateKey, createdAt",
      constructionRecords: "++id, legacyId, dateKey, createdAt, type, status, sourceId",
      pointLedger: "++id, legacyId, dateKey, createdAt, kind, sourceId",
      gameSessions: "++id, legacyId, dateKey, createdAt, status",
      rewardCoupons: "++id, legacyId, createdAt, type, expiresAt, usedAt",
      dailyReviews: "++id, &dateKey, createdAt",
      rewardMilestones: "++id, &threshold, unlockedAt",
    });
    this.version(5).stores({
      cbtRecords: "++id, legacyId, createdAt, problemType",
      hardStartRecords: "++id, legacyId, createdAt, verdict",
      recoveryRecords: "++id, legacyId, createdAt, verdict",
      gameToStudyRecords: "++id, legacyId, createdAt",
      activityLog: "++id, tool, event, createdAt",
      ruminationRecords: "++id, legacyId, createdAt, kind, status",
      upgradeChallenges: "++id, legacyId, createdAt, status, dueAt",
      dailyMainTasks: "++id, &dateKey, createdAt",
      constructionRecords: "++id, legacyId, dateKey, createdAt, type, status, sourceId",
      pointLedger: "++id, legacyId, dateKey, createdAt, kind, sourceId",
      gameSessions: "++id, legacyId, dateKey, createdAt, status",
      rewardCoupons: "++id, legacyId, createdAt, type, expiresAt, usedAt",
      dailyReviews: "++id, &dateKey, createdAt",
      rewardMilestones: "++id, &threshold, unlockedAt",
      avoidanceEvents: "++id, legacyId, dateKey, createdAt, primaryType, status",
      avoidanceTimers: "++id, legacyId, dateKey, createdAt, type, topicKey, stoppedAt",
      avoidanceDebts: "++id, legacyId, dateKey, createdAt, type, status, dueAt",
      executionPlans: "++id, legacyId, createdAt, role, status",
      executionChecklist: "++id, legacyId, planId, createdAt, completedAt, removedAt",
      ideaParking: "++id, legacyId, createdAt, status, approvedAt",
      backlogMilestones: "++id, legacyId, createdAt, completedAt, rewardGrantedAt",
      stopLists: "++id, legacyId, createdAt, dueAt, completedAt",
    });
    this.version(6).stores({
      cbtRecords: "++id, legacyId, createdAt, problemType",
      hardStartRecords: "++id, legacyId, createdAt, verdict",
      recoveryRecords: "++id, legacyId, createdAt, verdict",
      gameToStudyRecords: "++id, legacyId, createdAt",
      activityLog: "++id, tool, event, createdAt",
      ruminationRecords: "++id, legacyId, createdAt, kind, status",
      upgradeChallenges: "++id, legacyId, createdAt, status, dueAt",
      dailyMainTasks: "++id, &dateKey, createdAt",
      constructionRecords: "++id, legacyId, dateKey, createdAt, type, status, sourceId",
      pointLedger: "++id, legacyId, dateKey, createdAt, kind, sourceId",
      gameSessions: "++id, legacyId, dateKey, createdAt, status",
      rewardCoupons: "++id, legacyId, createdAt, type, expiresAt, usedAt",
      dailyReviews: "++id, &dateKey, createdAt",
      rewardMilestones: "++id, &threshold, unlockedAt",
      avoidanceEvents: "++id, legacyId, dateKey, createdAt, primaryType, status",
      avoidanceTimers: "++id, legacyId, dateKey, createdAt, type, topicKey, stoppedAt",
      avoidanceDebts: "++id, legacyId, dateKey, createdAt, type, status, dueAt",
      executionPlans: "++id, legacyId, createdAt, role, status",
      executionChecklist: "++id, legacyId, planId, createdAt, completedAt, removedAt",
      ideaParking: "++id, legacyId, createdAt, status, approvedAt",
      backlogMilestones: "++id, legacyId, createdAt, completedAt, rewardGrantedAt",
      stopLists: "++id, legacyId, createdAt, dueAt, completedAt",
      effortTasks: "++id, legacyId, dateKey, createdAt, category, status, completion, deletedAt",
      effortDayPlans: "++id, &dateKey, createdAt",
      effortPoints: "++id, legacyId, dateKey, createdAt, kind, reason, sourceId",
      effortRedemptions: "++id, legacyId, dateKey, createdAt, item",
    });
    this.version(7).stores({
      rpgProfiles: "id",
      rpgRecords: "++id, attribute, createdAt",
    });
    this.version(8).stores({
      lifeRecords: "++id, module, kind, status, occurredOn, createdAt, updatedAt, archivedAt, [module+occurredOn]",
      lifeSettings: "&key, updatedAt",
    });
    this.version(9).stores({
      cbtRecords: "++id, legacyId, createdAt, problemType",
      hardStartRecords: "++id, legacyId, createdAt, verdict",
      recoveryRecords: "++id, legacyId, createdAt, verdict",
      gameToStudyRecords: "++id, legacyId, createdAt",
      activityLog: "++id, tool, event, createdAt",
      ruminationRecords: "++id, legacyId, createdAt, kind, status",
      upgradeChallenges: "++id, legacyId, createdAt, status, dueAt",
      dailyMainTasks: "++id, &dateKey, createdAt",
      constructionRecords: "++id, legacyId, dateKey, createdAt, type, status, sourceId",
      pointLedger: "++id, legacyId, dateKey, createdAt, kind, sourceId",
      gameSessions: "++id, legacyId, dateKey, createdAt, status",
      rewardCoupons: "++id, legacyId, createdAt, type, expiresAt, usedAt",
      dailyReviews: "++id, &dateKey, createdAt",
      rewardMilestones: "++id, &threshold, unlockedAt",
      avoidanceEvents: "++id, legacyId, dateKey, createdAt, primaryType, status",
      avoidanceTimers: "++id, legacyId, dateKey, createdAt, type, topicKey, stoppedAt",
      avoidanceDebts: "++id, legacyId, dateKey, createdAt, type, status, dueAt",
      executionPlans: "++id, legacyId, createdAt, role, status",
      executionChecklist: "++id, legacyId, planId, createdAt, completedAt, removedAt",
      ideaParking: "++id, legacyId, createdAt, status, approvedAt",
      backlogMilestones: "++id, legacyId, createdAt, completedAt, rewardGrantedAt",
      stopLists: "++id, legacyId, createdAt, dueAt, completedAt",
      effortTasks: "++id, legacyId, dateKey, createdAt, category, status, completion, deletedAt",
      effortDayPlans: "++id, &dateKey, createdAt",
      effortPoints: "++id, legacyId, dateKey, createdAt, kind, reason, sourceId",
      effortRedemptions: "++id, legacyId, dateKey, createdAt, item",
      rpgProfiles: "id",
      rpgRecords: "++id, attribute, createdAt",
      lifeRecords: "++id, module, kind, status, occurredOn, createdAt, updatedAt, archivedAt, [module+occurredOn]",
      lifeSettings: "&key, updatedAt",
      quickTodos: "++id, createdAt, completedAt",
    });
  }
}

export const db = new WorkbenchDB();
