import type { ConstructionRecord, ConstructionType, GameSession, PointLedgerEntry } from "../types";

export const CONSTRUCTION_LABELS: Record<ConstructionType, string> = {
  focus: "30 分钟主线番茄钟",
  gym: "健身房训练 30 分钟",
  cardio: "无氧后的低强度有氧 30 分钟",
  social: "主动社交行动",
  meal: "正常减脂餐",
  cut: "3 分钟内成功中断反刍",
  night: "昨晚守住边界",
  daily_plan: "完成今日最低主线",
  resisted_optimization: "忍住优化冲动并直接执行",
  old_backlog: "完成旧坑里程碑",
};

export const POINTS_HALF: Record<ConstructionType, number> = {
  focus: 2,
  gym: 2,
  cardio: 2,
  social: 0,
  meal: 1,
  cut: 1,
  night: 2,
  daily_plan: 2,
  resisted_optimization: 1,
  old_backlog: 4,
};

export const DAILY_CAPS: Record<ConstructionType, number> = {
  focus: 2,
  gym: 1,
  cardio: 1,
  social: 1,
  meal: 1,
  cut: 2,
  night: 1,
  daily_plan: 1,
  resisted_optimization: 2,
  old_backlog: 1,
};

export function localDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function previousDateKey(date = new Date()) {
  const previous = new Date(date);
  previous.setDate(previous.getDate() - 1);
  return localDateKey(previous);
}

export function halfToPoints(value: number) {
  return (value / 2).toFixed(value % 2 ? 1 : 0);
}

export function pointBalance(entries: PointLedgerEntry[], dateKey: string) {
  return entries.filter((entry) => entry.dateKey === dateKey).reduce((sum, entry) => sum + entry.amountHalf, 0);
}

export function creditedCount(records: ConstructionRecord[], type: ConstructionType, dateKey: string) {
  return records.filter((record) =>
    record.dateKey === dateKey && record.type === type && record.status === "completed" && record.pointsHalf > 0
  ).length;
}

export function ordinaryMinutesUsed(sessions: GameSession[], dateKey: string) {
  return sessions.filter((session) => session.dateKey === dateKey && session.source === "points")
    .reduce((sum, session) => sum + session.minutes, 0);
}

export function runtimeGameStatus(session: GameSession, now = new Date()) {
  if (session.status === "running" && now >= new Date(session.endsAt)) {
    return now >= new Date(session.stopConfirmDueAt) ? "lost_control" : "awaiting_stop";
  }
  return session.status;
}
