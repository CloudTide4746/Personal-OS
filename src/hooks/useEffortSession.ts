import { useCallback, useEffect, useRef, useState } from "react";
import {
  BLUR_SUSPECT_SEC,
  IDLE_SUSPECT_SEC,
  LONG_RUN_CHECK_SEC,
  newId,
} from "../lib/effort";
import {
  type LiveSession,
  answerInterruption,
  createSession,
  loadSession,
  pauseSession,
  recordDistraction,
  resumeSession,
  saveSession,
  sessionToDraft,
  totalSecOf,
} from "../lib/effort-session";
import type { DistractionType, EffortTask, InterruptionAnswer } from "../types/effort";

export function useEffortSession() {
  const [session, setSession] = useState<LiveSession | null>(() => loadSession());
  const [now, setNow] = useState(() => Date.now());
  const ref = useRef(session);
  ref.current = session;
  // 操作时间戳单独存放：每秒重渲染都会重写 ref.current，不能挂在 session 上
  const activityRef = useRef(Date.now());

  useEffect(() => {
    saveSession(session);
  }, [session]);

  // ── 每秒推进 + 挂机检测 + 长时间强制检查 ──
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
      const live = ref.current;
      if (!live || live.paused || live.pending) return;

      const nowMs = Date.now();

      // 疑似挂机：页面可见但长时间无操作
      const idleSec = Math.floor((nowMs - activityRef.current) / 1000);
      if (document.visibilityState === "visible" && idleSec >= IDLE_SUSPECT_SEC) {
        setSession({
          ...live,
          pending: {
            id: newId(),
            kind: "idle",
            detectedAt: new Date(nowMs - idleSec * 1000).toISOString(),
            durationSec: idleSec,
          },
        });
        return;
      }

      // 连续计时超过 120 分钟：强制状态检查
      const totalSec = totalSecOf(live, nowMs);
      const dueChecks = Math.floor(totalSec / LONG_RUN_CHECK_SEC);
      if (dueChecks > live.longRunChecks) {
        setSession({ ...live, longRunChecks: dueChecks });
      }
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // ── 失焦检测 ──
  useEffect(() => {
    const onBlur = () => {
      const live = ref.current;
      if (!live || live.paused) return;
      setSession({ ...live, blurStartedAt: new Date().toISOString() });
    };

    const onFocus = () => {
      activityRef.current = Date.now();
      const live = ref.current;
      if (!live || !live.blurStartedAt) return;
      const awaySec = Math.floor((Date.now() - new Date(live.blurStartedAt).getTime()) / 1000);
      if (awaySec < BLUR_SUSPECT_SEC || live.pending) {
        setSession({ ...live, blurStartedAt: null, lastActivityAt: new Date().toISOString() });
        return;
      }
      setSession({
        ...live,
        blurStartedAt: null,
        lastActivityAt: new Date().toISOString(),
        pending: {
          id: newId(),
          kind: "blur",
          detectedAt: live.blurStartedAt,
          durationSec: awaySec,
        },
      });
    };

    const onActivity = () => {
      activityRef.current = Date.now();
    };

    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("pointerdown", onActivity);
    window.addEventListener("keydown", onActivity);
    return () => {
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pointerdown", onActivity);
      window.removeEventListener("keydown", onActivity);
    };
  }, []);

  const start = useCallback((input: Parameters<typeof createSession>[0]) => {
    activityRef.current = Date.now();
    setSession(createSession(input));
    setNow(Date.now());
  }, []);

  const togglePause = useCallback(() => {
    activityRef.current = Date.now();
    setSession((prev) => (prev ? (prev.paused ? resumeSession(prev) : pauseSession(prev)) : prev));
  }, []);

  const addDistraction = useCallback(
    (input: { type: DistractionType; minutes: number; returned: boolean }) => {
      activityRef.current = Date.now();
      setSession((prev) => (prev ? recordDistraction(prev, input) : prev));
    },
    [],
  );

  const answer = useCallback((value: InterruptionAnswer) => {
    activityRef.current = Date.now();
    setSession((prev) => (prev ? answerInterruption(prev, value) : prev));
  }, []);

  const acknowledgeLongRun = useCallback(() => {
    activityRef.current = Date.now();
    setNow(Date.now());
  }, []);

  /** 冻结为草稿，进入复盘。会话保留直到复盘保存或丢弃 */
  const freeze = useCallback((): EffortTask | null => {
    const live = ref.current;
    return live ? sessionToDraft(live) : null;
  }, []);

  const clear = useCallback(() => {
    setSession(null);
    saveSession(null);
  }, []);

  return {
    session,
    now,
    start,
    togglePause,
    addDistraction,
    answer,
    acknowledgeLongRun,
    freeze,
    clear,
  };
}
