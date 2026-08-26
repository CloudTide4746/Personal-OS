export interface ActivityLogEntry {
  id?: number;
  tool: "cbt" | "game-to-study" | "hard-start" | "focus-recovery" | "rumination";
  event: "open" | "complete";
  createdAt: Date;
}

export interface WeeklyStats {
  cbtCount: number;
  switchCount: number;
  hardStartCount: number;
  recoveryCount: number;
  streak: number;
}

export type AccentColor = "green" | "blue" | "purple" | "amber";
