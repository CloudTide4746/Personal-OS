import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  useCbtRecords,
  useExecutionAvoidance,
  useHardStartRecords,
  useRecoveryRecords,
  useRuminationRecords,
  useRuminationRewards,
} from "../hooks/useDB";
import { useEffortData } from "../hooks/useEffort";
import { AppIcon } from "../components/ui/AppIcon";
import { halfToPoints, localDateKey } from "../lib/rumination-rewards";

type Range = "today" | "week" | "month" | "all";

const RANGE_OPTIONS: { value: Range; label: string }[] = [
  { value: "today", label: "今日" },
  { value: "week", label: "近 7 天" },
  { value: "month", label: "近 30 天" },
  { value: "all", label: "全部" },
];

const toDate = (value: Date | string) => value instanceof Date ? value : new Date(value);
const minutesBetween = (start: Date | string, end: Date | string | null) =>
  end ? Math.max(0, Math.round((toDate(end).getTime() - toDate(start).getTime()) / 60_000)) : 0;

export default function AnalyticsDashboard() {
  const navigate = useNavigate();
  const [range, setRange] = useState<Range>("week");
  const rewards = useRuminationRewards();
  const hard = useHardStartRecords() ?? [];
  const recovery = useRecoveryRecords() ?? [];
  const cbt = useCbtRecords() ?? [];
  const rumination = useRuminationRecords() ?? [];
  const avoidance = useExecutionAvoidance();
  const effortData = useEffortData();

  const report = useMemo(() => {
    const end = new Date();
    end.setHours(23, 59, 59, 999);
    const start = new Date(end);
    const dayCount = range === "today" ? 1 : range === "week" ? 7 : range === "month" ? 30 : 0;
    if (dayCount) start.setDate(start.getDate() - (dayCount - 1));
    else start.setTime(0);
    const inRange = (value: Date | string) => toDate(value) >= start && toDate(value) <= end;
    const construction = (rewards?.construction ?? []).filter((record) => record.status === "completed" && inRange(record.occurredAt));
    const hardRecords = hard.filter((record) => inRange(record.createdAt));
    const recoveryRecords = recovery.filter((record) => inRange(record.createdAt));
    const ruminationRecords = rumination.filter((record) => inRange(record.createdAt));
    const effortRecords = (effortData?.tasks ?? []).filter(
      (t) => !t.deletedAt && t.status === "finished" && inRange(t.createdAt),
    );
    const pointsEarnedHalf = (rewards?.ledger ?? []).filter((entry) => entry.kind === "earn" && inRange(entry.createdAt)).reduce((sum, entry) => sum + entry.amountHalf, 0);
    const gameMinutes = (rewards?.games ?? []).filter((record) => inRange(record.createdAt)).reduce((sum, record) => sum + record.minutes, 0);
    const constructionMinutes = construction.reduce((sum, record) => sum + minutesBetween(record.occurredAt, record.endedAt), 0);
    const hardMinutes = hardRecords.reduce((sum, record) => sum + (record.actualMin || 0), 0);
    const recoveryMinutes = recoveryRecords.reduce((sum, record) => sum + (record.bodyDuration || 0) + (record.coolDuration || 0), 0);
    const interruptMinutes = ruminationRecords.reduce((sum, record) => sum + (record.durationMinutes || 0), 0);
    const effortMinutes = effortRecords.reduce((sum, t) => sum + Math.round((t.effectiveSec ?? 0) / 60), 0);
    const focusMinutes = constructionMinutes + hardMinutes + recoveryMinutes + interruptMinutes + effortMinutes;
    const mainlineCompleted = (rewards?.mainTasks ?? []).filter((task) => task.completedAt && inRange(task.completedAt)).length;
    const activeDebts = avoidance?.debts.filter((debt) => !["completed", "invalid"].includes(debt.status)).length ?? 0;
    const dayTotal = range === "all" ? Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86_400_000) + 1) : dayCount;
    const series = Array.from({ length: Math.min(dayTotal, 30) }, (_, index) => {
      const date = new Date(end);
      date.setHours(12, 0, 0, 0);
      date.setDate(date.getDate() - (Math.min(dayTotal, 30) - 1 - index));
      const key = localDateKey(date);
      const withinDay = (value: Date | string) => localDateKey(toDate(value)) === key;
      const build = (rewards?.construction ?? []).filter((record) => record.status === "completed" && withinDay(record.occurredAt)).reduce((sum, record) => sum + minutesBetween(record.occurredAt, record.endedAt), 0);
      const hardTime = hard.filter((record) => withinDay(record.createdAt)).reduce((sum, record) => sum + (record.actualMin || 0), 0);
      const recoveryTime = recovery.filter((record) => withinDay(record.createdAt)).reduce((sum, record) => sum + (record.bodyDuration || 0) + (record.coolDuration || 0), 0);
      const interrupted = rumination.filter((record) => withinDay(record.createdAt)).reduce((sum, record) => sum + (record.durationMinutes || 0), 0);
      const effortTime = (effortData?.tasks ?? [])
        .filter((t) => !t.deletedAt && t.status === "finished" && withinDay(t.createdAt))
        .reduce((sum, t) => sum + Math.round((t.effectiveSec ?? 0) / 60), 0);
      return { key, label: dayTotal > 7 ? `${date.getMonth() + 1}/${date.getDate()}` : index === Math.min(dayTotal, 30) - 1 ? "今日" : `${date.getMonth() + 1}/${date.getDate()}`, minutes: build + hardTime + recoveryTime + interrupted + effortTime };
    });
    return {
      start, focusMinutes, constructionMinutes, hardMinutes, recoveryMinutes, interruptMinutes, effortMinutes,
      constructionCount: construction.length, pointsEarnedHalf, gameMinutes, mainlineCompleted, activeDebts,
      cbtCount: cbt.filter((record) => inRange(record.createdAt)).length, series,
    };
  }, [avoidance, cbt, effortData, hard, range, recovery, rewards, rumination]);

  const maxMinutes = Math.max(15, ...report.series.map((item) => item.minutes));
  const focusHours = (report.focusMinutes / 60).toFixed(report.focusMinutes % 60 ? 1 : 0);
  const sources = [
    { label: "现实建设", minutes: report.constructionMinutes, color: "#16805a" },
    { label: "有效投入", minutes: report.effortMinutes, color: "#0ea5e9" },
    { label: "难事启动", minutes: report.hardMinutes, color: "#7b67d1" },
    { label: "专注恢复", minutes: report.recoveryMinutes, color: "#d46b08" },
    { label: "反刍拦截", minutes: report.interruptMinutes, color: "#3370ff" },
  ].filter((item) => item.minutes > 0);

  return (
    <div className="analytics-page animate-fade-in">
      <header className="analytics-hero">
        <div>
          <p className="workspace-eyebrow">DATA REVIEW</p>
          <h1>行动数据看板</h1>
          <p>把所有专注、建设、奖励与阻力放进同一张复盘桌面。</p>
        </div>
        <button className="analytics-back" onClick={() => navigate("/")}><AppIcon name="home" /> 返回今日概览</button>
      </header>

      <div className="analytics-range" role="tablist" aria-label="数据范围">
        {RANGE_OPTIONS.map((option) => <button key={option.value} role="tab" aria-selected={range === option.value} className={range === option.value ? "active" : ""} onClick={() => setRange(option.value)}>{option.label}</button>)}
      </div>

      <section className="analytics-spotlight">
        <div className="analytics-focus-total">
          <span>累计专注投入</span>
          <strong>{focusHours}<i> 小时</i></strong>
          <p>{report.focusMinutes} 分钟 · 来自所有已记录的建设与专注流程</p>
        </div>
        <div className="analytics-spotlight-copy">
          <span>本周期工作密度</span>
          <strong>{report.focusMinutes ? `平均每天 ${Math.round(report.focusMinutes / Math.max(1, report.series.length))} 分钟` : "从第一条建设记录开始"}</strong>
          <p>手动建设已填写时长后会立即计入这里；旧记录会保留为未计时。</p>
        </div>
        <button onClick={() => navigate("/rewards")}>登记建设 <AppIcon name="chevron" /></button>
      </section>

      <section className="analytics-kpis" aria-label="核心指标">
        <div><span>建设积分</span><strong>{halfToPoints(report.pointsEarnedHalf)}</strong><small>本周期入账</small></div>
        <div><span>完成建设</span><strong>{report.constructionCount}</strong><small>条真实产出</small></div>
        <div><span>主线闭环</span><strong>{report.mainlineCompleted}</strong><small>天完成主线</small></div>
        <div><span>游戏时长</span><strong>{report.gameMinutes}<i> 分</i></strong><small>已兑换娱乐</small></div>
        <div className={report.activeDebts ? "warning" : ""}><span>未清欠账</span><strong>{report.activeDebts}</strong><small>{report.activeDebts ? "仍需优先处理" : "当前没有阻塞"}</small></div>
      </section>

      <div className="analytics-grid">
        <section className="analytics-panel analytics-trend">
          <div className="analytics-panel-heading"><div><span>节奏曲线</span><h2>每日专注投入</h2></div><small>单位：分钟</small></div>
          <div className="analytics-bars" role="img" aria-label="每日专注投入柱状图">
            {report.series.map((item) => <div className="analytics-bar-column" key={item.key}>
              <strong>{item.minutes || ""}</strong><div><span style={{ height: `${Math.max(item.minutes ? 8 : 2, item.minutes / maxMinutes * 100)}%` }} /></div><small>{item.label}</small>
            </div>)}
          </div>
        </section>

        <section className="analytics-panel analytics-sources">
          <div className="analytics-panel-heading"><div><span>时间去向</span><h2>专注来源拆分</h2></div><small>{report.focusMinutes} 分钟</small></div>
          {sources.length ? <>
            <div className="analytics-source-bar">{sources.map((item) => <span key={item.label} style={{ width: `${item.minutes / report.focusMinutes * 100}%`, background: item.color }} />)}</div>
            <div className="analytics-source-list">{sources.map((item) => <div key={item.label}><i style={{ background: item.color }} /><span>{item.label}</span><strong>{item.minutes} 分</strong><small>{Math.round(item.minutes / report.focusMinutes * 100)}%</small></div>)}</div>
          </> : <div className="analytics-empty"><AppIcon name="clock" /><strong>还没有可累计的时长</strong><span>完成一次手动建设登记，并填写时长后就会出现在这里。</span></div>}
        </section>

        <section className="analytics-panel analytics-review">
          <div className="analytics-panel-heading"><div><span>复盘信号</span><h2>行为覆盖面</h2></div></div>
          <div className="analytics-review-list">
            <div><span>CBT 梳理</span><strong>{report.cbtCount} 次</strong></div>
            <div><span>现实建设</span><strong>{report.constructionCount} 条</strong></div>
            <div><span>建设时间</span><strong>{report.constructionMinutes} 分</strong></div>
            <div><span>难事启动</span><strong>{report.hardMinutes} 分</strong></div>
          </div>
          <button onClick={() => navigate("/history")}>查看全部原始记录 <AppIcon name="chevron" /></button>
        </section>
      </div>
    </div>
  );
}
