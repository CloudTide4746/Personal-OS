import { useMemo, useState } from "react";
import { db } from "../lib/db";
import {
  dateKeyOf,
  dayMetrics,
  rangeStats,
  withMetrics,
} from "../lib/effort";
import { ensureDayPlan, syncPoints, useEffortData } from "../hooks/useEffort";
import { useEffortSession } from "../hooks/useEffortSession";
import { EffortStartForm } from "../components/effort/EffortStartForm";
import { EffortTimer } from "../components/effort/EffortTimer";
import { EffortReview } from "../components/effort/EffortReview";
import { EffortToday } from "../components/effort/EffortToday";
import { EffortStats } from "../components/effort/EffortStats";
import { EffortRecords } from "../components/effort/EffortRecords";
import { EffortRewards } from "../components/effort/EffortRewards";
import { QuickTools } from "../components/effort/QuickTools";
import type { EffortTask } from "../types/effort";

type Tab = "today" | "stats" | "records" | "rewards";

const TABS: { value: Tab; label: string }[] = [
  { value: "today", label: "今日执行" },
  { value: "stats", label: "七日 / 三十日" },
  { value: "records", label: "全部记录" },
  { value: "rewards", label: "积分兑换" },
];

export default function EffortSystem() {
  const [tab, setTab] = useState<Tab>("today");
  const [draft, setDraft] = useState<EffortTask | null>(null);
  const data = useEffortData();
  const { session, now, start, togglePause, addDistraction, answer, freeze, clear } = useEffortSession();

  const dateKey = dateKeyOf();
  const tasks = data?.tasks ?? [];
  const plans = data?.plans ?? [];
  const plan = plans.find((p) => p.dateKey === dateKey);

  const metrics = useMemo(() => dayMetrics(tasks, dateKey, plan), [tasks, dateKey, plan]);
  const week = useMemo(() => rangeStats(tasks, plans, 7, dateKey), [tasks, plans, dateKey]);
  const month = useMemo(() => rangeStats(tasks, plans, 30, dateKey), [tasks, plans, dateKey]);
  const todayTasks = useMemo(() => tasks.filter((t) => t.dateKey === dateKey), [tasks, dateKey]);

  const handleStart = async (input: Parameters<typeof start>[0]) => {
    await ensureDayPlan(dateKey);
    start(input);
  };

  const handleFinish = (mode: "early" | "abandon") => {
    const frozen = freeze();
    if (!frozen) return;
    setDraft(mode === "abandon" ? { ...frozen, completion: "abandoned" } : frozen);
  };

  const handleSave = async (task: EffortTask) => {
    const final = withMetrics(task);
    await db.effortTasks.add(final);
    if (final.planItemId && final.completion === "completed") {
      const current = await ensureDayPlan(final.dateKey);
      await db.effortDayPlans.update(current.id!, {
        items: current.items.map((i) =>
          i.id === final.planItemId && !i.doneAt ? { ...i, doneAt: new Date() } : i,
        ),
        updatedAt: new Date(),
      });
    }
    await syncPoints(final.dateKey);
    setDraft(null);
    clear();
  };

  return (
    <div className="effort-page animate-fade-in">
      <header className="effort-hero">
        <div>
          <p className="workspace-eyebrow">EFFECTIVE EFFORT</p>
          <h1>有效投入测评</h1>
          <p>时间只是成本，不等于成果。计时不会自动算作有效投入。</p>
        </div>
        <div className="effort-hero-score">
          <span>今日投入质量</span>
          <strong>{metrics.score}</strong>
          <small>有效 {metrics.mainEffectiveMin} 分 / 计时 {metrics.totalTimedMin} 分</small>
        </div>
      </header>

      <div className="effort-tabs" role="tablist" aria-label="有效投入视图">
        {TABS.map((item) => (
          <button
            key={item.value}
            role="tab"
            aria-selected={tab === item.value}
            className={tab === item.value ? "active" : ""}
            onClick={() => setTab(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "today" && (
        <>
          <QuickTools />
          {draft ? (
            <EffortReview draft={draft} onSave={handleSave} onCancel={() => setDraft(null)} />
          ) : session ? (
            <EffortTimer
              session={session}
              now={now}
              onTogglePause={togglePause}
              onDistraction={addDistraction}
              onAnswer={answer}
              onFinish={handleFinish}
            />
          ) : (
            <EffortStartForm
              plan={plan}
              todayTasks={todayTasks}
              maintenanceMin={metrics.maintenanceMin}
              onStart={handleStart}
            />
          )}
          <EffortToday dateKey={dateKey} metrics={metrics} weekStats={week} plan={plan} />
        </>
      )}

      {tab === "stats" && <EffortStats week={week} month={month} />}
      {tab === "records" && <EffortRecords tasks={tasks} />}
      {tab === "rewards" && (
        <EffortRewards
          points={data?.points ?? []}
          redemptions={data?.redemptions ?? []}
          metrics={metrics}
          plan={plan}
        />
      )}
    </div>
  );
}
