import type {
  DistractionType,
  EffortCategory,
  EffortDistraction,
  EffortInterruption,
  EffortIntegrity,
  EffortTask,
  InterruptionAnswer,
  InterruptionKind,
} from "../types/effort";
import { dateKeyOf, newId } from "./effort";

const STORAGE_KEY = "effort_live_session";

export interface PendingInterruption {
  id: string;
  kind: InterruptionKind;
  detectedAt: string;
  durationSec: number;
}

export interface LiveSession {
  legacyId: string;
  dateKey: string;
  category: EffortCategory;
  title: string;
  standard: string;
  plannedMinutes: number;
  planItemId: string | null;
  startedAt: string;
  paused: boolean;
  pausedSec: number;
  pauseStartedAt: string | null;
  segmentStartedAt: string | null;
  segments: { startedAt: string; endedAt: string }[];
  distractions: EffortDistraction[];
  interruptions: EffortInterruption[];
  pending: PendingInterruption | null;
  longRunChecks: number;
  lastActivityAt: string;
  blurStartedAt: string | null;
}

export function loadSession(): LiveSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as LiveSession) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: LiveSession | null): void {
  if (!session) {
    localStorage.removeItem(STORAGE_KEY);
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
}

export function createSession(input: {
  category: EffortCategory;
  title: string;
  standard: string;
  plannedMinutes: number;
  planItemId: string | null;
}): LiveSession {
  const now = new Date().toISOString();
  return {
    legacyId: newId(),
    dateKey: dateKeyOf(),
    ...input,
    startedAt: now,
    paused: false,
    pausedSec: 0,
    pauseStartedAt: null,
    segmentStartedAt: now,
    segments: [],
    distractions: [],
    interruptions: [],
    pending: null,
    longRunChecks: 0,
    lastActivityAt: now,
    blurStartedAt: null,
  };
}

/** 结束当前连续专注片段 */
function closeSegment(session: LiveSession, at = new Date()): LiveSession {
  if (!session.segmentStartedAt) return session;
  return {
    ...session,
    segments: [...session.segments, { startedAt: session.segmentStartedAt, endedAt: at.toISOString() }],
    segmentStartedAt: null,
  };
}

export function pauseSession(session: LiveSession): LiveSession {
  if (session.paused) return session;
  const now = new Date();
  return { ...closeSegment(session, now), paused: true, pauseStartedAt: now.toISOString() };
}

export function resumeSession(session: LiveSession): LiveSession {
  if (!session.paused) return session;
  const now = new Date();
  const pausedFor = session.pauseStartedAt
    ? Math.floor((now.getTime() - new Date(session.pauseStartedAt).getTime()) / 1000)
    : 0;
  return {
    ...session,
    paused: false,
    pauseStartedAt: null,
    pausedSec: session.pausedSec + Math.max(0, pausedFor),
    segmentStartedAt: now.toISOString(),
    lastActivityAt: now.toISOString(),
  };
}

/** 记录分心，同时打断当前专注片段 */
export function recordDistraction(
  session: LiveSession,
  input: { type: DistractionType; minutes: number; returned: boolean },
): LiveSession {
  const now = new Date();
  const closed = closeSegment(session, now);
  return {
    ...closed,
    distractions: [...closed.distractions, { id: newId(), at: now, ...input }],
    segmentStartedAt: input.returned ? now.toISOString() : null,
    lastActivityAt: now.toISOString(),
  };
}

export function answerInterruption(session: LiveSession, answer: InterruptionAnswer): LiveSession {
  const pending = session.pending;
  if (!pending) return session;
  const deducted =
    answer === "away" ? pending.durationSec : answer === "partial" ? Math.round(pending.durationSec / 2) : 0;
  const now = new Date();
  const entry: EffortInterruption = {
    id: pending.id,
    kind: pending.kind,
    detectedAt: new Date(pending.detectedAt),
    durationSec: pending.durationSec,
    answer,
    deductedSec: deducted,
  };
  // 自述离开或部分离开 → 打断连续专注
  const base = answer === "working" ? session : closeSegment(session, now);
  return {
    ...base,
    interruptions: [...base.interruptions, entry],
    pending: null,
    segmentStartedAt: base.segmentStartedAt ?? (session.paused ? null : now.toISOString()),
    lastActivityAt: now.toISOString(),
    blurStartedAt: null,
  };
}

/** 总计时（墙钟秒数，含暂停） */
export function totalSecOf(session: LiveSession, now = Date.now()): number {
  return Math.max(0, Math.floor((now - new Date(session.startedAt).getTime()) / 1000));
}

/** 当前暂停中也要实时累计 */
export function livePausedSec(session: LiveSession, now = Date.now()): number {
  if (!session.paused || !session.pauseStartedAt) return session.pausedSec;
  const current = Math.floor((now - new Date(session.pauseStartedAt).getTime()) / 1000);
  return session.pausedSec + Math.max(0, current);
}

function decideIntegrity(session: LiveSession, totalSec: number): EffortIntegrity {
  const deducted = session.interruptions.reduce((s, i) => s + i.deductedSec, 0);
  if (totalSec > 0 && deducted >= totalSec * 0.5) return "confirmed_away";
  const idleFlag = session.interruptions.some((i) => i.kind === "idle" && i.answer !== "working");
  return idleFlag ? "suspect_idle" : "clean";
}

/** 把会话冻结为待复盘的任务草稿 */
export function sessionToDraft(session: LiveSession, now = new Date()): EffortTask {
  const closed = closeSegment(session, now);
  const totalSec = totalSecOf(session, now.getTime());
  const pausedSec = livePausedSec(session, now.getTime());

  return {
    legacyId: session.legacyId,
    dateKey: session.dateKey,
    createdAt: new Date(session.startedAt),
    category: session.category,
    title: session.title,
    standard: session.standard,
    plannedMinutes: session.plannedMinutes,
    planItemId: session.planItemId,
    startedAt: new Date(session.startedAt),
    endedAt: now,
    status: "finished",
    totalSec,
    pausedSec,
    distractions: closed.distractions,
    interruptions: closed.interruptions,
    segments: closed.segments.map((s) => ({
      startedAt: new Date(s.startedAt),
      endedAt: new Date(s.endedAt),
    })),
    completion: null,
    output: "",
    focusScore: null,
    stuckAt: "",
    excluded: "",
    nextStep: "",
    overrunReason: "",
    integrity: decideIntegrity(closed, totalSec),
    isBackfill: false,
    longRunChecks: session.longRunChecks,
    edits: [],
    deletedAt: null,
    deleteReason: "",
    distractionSec: 0,
    awaySec: 0,
    actualSec: 0,
    effectiveSec: 0,
    deepSec: 0,
  };
}
