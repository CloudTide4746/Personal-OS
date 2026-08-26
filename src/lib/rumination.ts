import type { PenaltyType, RuminationRecord, RuminationStatus } from "../types/rumination";

export const PENALTY_LABELS: Record<PenaltyType, string> = {
  focus: "30 分钟主线任务番茄钟",
  gym: "健身房训练 30 分钟",
  cardio: "30 分钟低强度有氧",
  meal: "下一顿正常减脂餐",
};

export function derivePenalty(state: { importantTaskPending: boolean; exercisedToday: boolean; strengthTrainedToday: boolean }): PenaltyType {
  if (state.importantTaskPending) return "focus";
  if (!state.exercisedToday) return "gym";
  if (state.strengthTrainedToday) return "cardio";
  return "meal";
}

export function getRuntimeStatus(record: Pick<RuminationRecord, "status" | "startDeadlineAt" | "executionEndsAt">, now = new Date()): RuminationStatus {
  if (record.status === "pending" && record.startDeadlineAt && now >= new Date(record.startDeadlineAt)) return "escalated";
  if (record.status === "running" && record.executionEndsAt && now >= new Date(record.executionEndsAt)) return "review";
  return record.status;
}

export function isMealPenaltyAvailable(records: Pick<RuminationRecord, "actualPenalty" | "createdAt">[], now = new Date()) {
  const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  return records.filter((record) => record.actualPenalty === "meal" && new Date(record.createdAt) >= start).length < 2;
}

export function violationCount(records: Pick<RuminationRecord, "kind" | "createdAt">[], now = new Date()) {
  const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  return records.filter((record) => record.kind === "violation" && new Date(record.createdAt) >= start).length;
}
