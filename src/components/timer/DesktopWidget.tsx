import { useEffect, useRef, type PointerEvent } from "react";
import { Timer } from "lucide-react";
import { useQuickTimer, useQuickTimerStore } from "../../stores/quickTimerStore";
import "./desktop-widget.css";

export default function DesktopWidget() {
  const { remaining, elapsedSec, timerActive, mode, durationMin } = useQuickTimer();
  const pointer = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const done = mode === "countdown" && elapsedSec >= durationMin * 60;
  const time = remaining >= 3600
    ? `${Math.floor(remaining / 3600)}:${String(Math.floor(remaining / 60) % 60).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`
    : `${String(Math.floor(remaining / 60)).padStart(2, "0")}:${String(remaining % 60).padStart(2, "0")}`;

  useEffect(() => window.personalOS?.widget.onAction((action) => {
    const timer = useQuickTimerStore.getState();
    if (action === "toggle") {
      if (timer.startedAt === null) timer.start(); else timer.pause();
    } else if (action === "reset") timer.reset();
    else if (action === "stopwatch") { timer.reset(); timer.configure({ mode: "stopwatch" }); }
    else if (action.startsWith("countdown:")) {
      timer.reset();
      timer.configure({ mode: "countdown", durationMin: Number(action.split(":")[1]) });
    }
  }), []);

  const finishDrag = (event: PointerEvent<HTMLButtonElement>) => {
    if (!pointer.current) return;
    pointer.current = null;
    window.personalOS?.widget.dragEnd();
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
  };

  return (
    <button
      type="button"
      className={`desktop-orb${timerActive ? " is-running" : ""}${done ? " is-done" : ""}`}
      aria-label={`桌面计时器，${done ? "已完成" : timerActive ? "计时中" : "已暂停"}，${time}。右键打开快捷菜单，双击打开计时器。`}
      title={`${mode === "countdown" ? "倒计时" : "正计时"} ${time}${done ? " · 已完成" : ""}\n拖动移动 · 右键快捷菜单 · 双击打开计时器`}
      onContextMenu={(event) => { event.preventDefault(); void window.personalOS?.widget.showMenu(timerActive); }}
      onDoubleClick={() => { void window.personalOS?.widget.openMain(); }}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " " || event.key === "ContextMenu" || (event.shiftKey && event.key === "F10")) {
          event.preventDefault();
          void window.personalOS?.widget.showMenu(timerActive);
        }
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        pointer.current = { x: event.screenX, y: event.screenY, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
        window.personalOS?.widget.dragStart();
      }}
      onPointerMove={(event) => {
        const origin = pointer.current;
        if (!origin) return;
        if (Math.hypot(event.screenX - origin.x, event.screenY - origin.y) > 4) origin.moved = true;
        if (origin.moved) window.personalOS?.widget.dragMove();
      }}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      onLostPointerCapture={() => { pointer.current = null; window.personalOS?.widget.dragEnd(); }}
    >
      <svg className="desktop-orb-ring" viewBox="0 0 56 56" aria-hidden="true">
        <circle cx="28" cy="28" r="25" className="desktop-orb-track" />
        <circle cx="28" cy="28" r="25" className="desktop-orb-progress" strokeDasharray={Math.PI * 50} strokeDashoffset={mode === "countdown" ? Math.PI * 50 * Math.min(1, elapsedSec / (durationMin * 60)) : 0} />
      </svg>
      <Timer size={elapsedSec > 0 || timerActive ? 19 : 25} strokeWidth={1.8} aria-hidden="true" />
      {(elapsedSec > 0 || timerActive || mode === "countdown") && <span className={remaining >= 3600 ? "is-long" : ""}>{done ? "完成" : time}</span>}
    </button>
  );
}
