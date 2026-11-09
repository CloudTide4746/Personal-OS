import { useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../lib/db";
import { dateKeyOf, formatDuration, newId, withMetrics } from "../../lib/effort";
import { addEffortTask } from "../../hooks/useEffort";
import type { EffortCategory, EffortTask } from "../../types/effort";
import { elapsedOf, useQuickTimer, useQuickTimerStore } from "../../stores/quickTimerStore";

const CATEGORIES: { value: EffortCategory; label: string }[] = [
  { value: "main_tech", label: "主线技术" }, { value: "course", label: "课程学习" },
  { value: "interview", label: "面试准备" }, { value: "fitness", label: "健身" },
  { value: "social", label: "社交" }, { value: "maintenance", label: "系统维护" },
  { value: "other", label: "其他" },
];

export function QuickTools() {
  const todos = useLiveQuery(() => db.quickTodos.orderBy("createdAt").reverse().toArray(), []) ?? [];
  const [todoTitle, setTodoTitle] = useState("");
  const { mode, durationMin, category, taskTitle, elapsedSec, remaining, timerActive, configure, start, pause, reset } = useQuickTimer();
  const [saving, setSaving] = useState(false);

  const addTodo = async (event: FormEvent) => {
    event.preventDefault();
    const title = todoTitle.trim();
    if (!title) return;
    await db.quickTodos.add({ title, createdAt: new Date(), completedAt: null });
    setTodoTitle("");
  };

  const saveTime = async () => {
    const seconds = elapsedOf(useQuickTimerStore.getState());
    if (seconds < 1 || !taskTitle.trim() || saving) return;
    setSaving(true);
    const now = new Date();
    const task: EffortTask = {
      legacyId: newId(), dateKey: dateKeyOf(now), createdAt: now, category, title: taskTitle.trim(),
      standard: "轻量计时记录", plannedMinutes: mode === "countdown" ? durationMin : Math.max(1, Math.round(seconds / 60)),
      planItemId: null, startedAt: new Date(now.getTime() - seconds * 1000), endedAt: now, status: "finished",
      totalSec: seconds, pausedSec: 0, distractions: [], interruptions: [],
      segments: [{ startedAt: new Date(now.getTime() - seconds * 1000), endedAt: now }],
      completion: "partial", output: "", focusScore: null, stuckAt: "", excluded: "", nextStep: "", overrunReason: "",
      integrity: "clean", isBackfill: false, longRunChecks: 0, edits: [], deletedAt: null, deleteReason: "",
      distractionSec: 0, awaySec: 0, actualSec: seconds, effectiveSec: 0, deepSec: 0,
    };
    await addEffortTask(withMetrics(task));
    reset();
    configure({ taskTitle: "" });
    setSaving(false);
  };

  return (
    <section className="quick-tools-grid">
      <article className="effort-panel quick-todo-panel">
        <div className="effort-panel-heading"><div><span className="effort-kicker">QUICK LIST</span><h2>轻量待办</h2></div><small>自动保存在本机</small></div>
        <form className="quick-todo-form" onSubmit={addTodo}>
          <input value={todoTitle} onChange={(e) => setTodoTitle(e.target.value)} maxLength={100} placeholder="添加一件要做的事" aria-label="待办内容" />
          <button type="submit" disabled={!todoTitle.trim()}>添加</button>
        </form>
        <div className="quick-todo-list">
          {todos.length === 0 ? <p className="quick-tools-empty">写下一件小事，完成后勾选即可。</p> : todos.map((todo) => (
            <div className={`quick-todo-row${todo.completedAt ? " is-done" : ""}`} key={todo.id}>
              <input type="checkbox" checked={Boolean(todo.completedAt)} aria-label={`完成 ${todo.title}`} onChange={() => db.quickTodos.update(todo.id!, { completedAt: todo.completedAt ? null : new Date() })} />
              <span>{todo.title}</span>
              <button type="button" aria-label={`删除 ${todo.title}`} onClick={() => db.quickTodos.delete(todo.id!)}>删除</button>
            </div>
          ))}
        </div>
      </article>

      <article className="effort-panel quick-timer-panel">
        <div className="effort-panel-heading"><div><span className="effort-kicker">QUICK TIMER</span><h2>正计时 / 倒计时</h2></div></div>
        <div className="quick-timer-modes">
          <button type="button" className={mode === "stopwatch" ? "active" : ""} disabled={timerActive} onClick={() => configure({ mode: "stopwatch" })}>正计时</button>
          <button type="button" className={mode === "countdown" ? "active" : ""} disabled={timerActive} onClick={() => configure({ mode: "countdown" })}>倒计时</button>
          {mode === "countdown" && <label><input type="number" min="1" max="600" value={durationMin} disabled={timerActive} onChange={(e) => configure({ durationMin: Math.min(600, Math.max(1, Number(e.target.value) || 1)) })} /> 分钟</label>}
        </div>
        <strong className="quick-timer-display">{formatDuration(remaining)}</strong>
        <label className="quick-timer-field"><span>投入内容</span><input value={taskTitle} maxLength={100} placeholder="例如：阅读课程第 3 章" onChange={(e) => configure({ taskTitle: e.target.value })} /></label>
        <label className="quick-timer-field"><span>投入类别</span><select value={category} onChange={(e) => configure({ category: e.target.value as EffortCategory })}>{CATEGORIES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        <div className="quick-timer-actions">
          {!timerActive ? <button type="button" onClick={start}>{elapsedSec > 0 ? "继续" : "开始"}</button> : <button type="button" className="secondary" onClick={pause}>暂停</button>}
          {elapsedSec > 0 && <button type="button" disabled={saving || !taskTitle.trim()} onClick={saveTime}>{saving ? "保存中…" : "结束并计入投入"}</button>}
          {elapsedSec > 0 && !timerActive && <button type="button" className="text" onClick={reset}>重置</button>}
        </div>
        <p className="quick-tools-empty">保存后按投入类别计入今日及七日投入统计。</p>
      </article>
    </section>
  );
}
