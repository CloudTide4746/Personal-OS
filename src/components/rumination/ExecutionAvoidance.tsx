import { useEffect, useMemo, useState } from "react";
import { db } from "../../lib/db";
import { localDateKey } from "../../lib/rumination-rewards";
import { useExecutionAvoidance, useRuminationRewards } from "../../hooks/useDB";
import type { AvoidancePenaltyType, AvoidanceTimerType, AvoidanceViolationType } from "../../types";
import { useUIStore } from "../../stores/uiStore";
import { Button } from "../ui/Button";
import { Card, CardHeader } from "../ui/Card";

const violationLabels: Record<AvoidanceViolationType, string> = {
  tool_optimization: "优化工具超时",
  repeated_research: "重复研究方法",
  new_project: "已经开新坑",
};
const penaltyLabels: Record<AvoidancePenaltyType, string> = {
  focus_30: "30分钟主线番茄钟",
  gym_30: "健身30分钟",
  close_and_focus: "关闭新坑并完成30分钟旧任务",
  focus_60: "两个30分钟主线番茄钟",
  morning_90: "次日上午90分钟补主线",
  stop_list: "完成停止清单",
};
const timerLabels: Record<AvoidanceTimerType, string> = {
  optimization: "系统优化",
  research: "方法研究",
  main_focus: "主线执行",
};
const uid = () => crypto.randomUUID();
const dateValue = (value: Date | string) => value instanceof Date ? value : new Date(value);
const minutesBetween = (start: Date | string, end: Date | string) =>
  Math.max(0, (dateValue(end).getTime() - dateValue(start).getTime()) / 60_000);
const fmt = (seconds: number) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

function penaltyFor(type: AvoidanceViolationType, trained: boolean): AvoidancePenaltyType {
  if (type === "new_project") return "close_and_focus";
  if (type === "repeated_research" && !trained) return "gym_30";
  return "focus_30";
}

export function ExecutionAvoidance() {
  const data = useExecutionAvoidance();
  const rewards = useRuminationRewards();
  const toast = useUIStore((state) => state.showToast);
  const [tab, setTab] = useState<"today" | "plan" | "parking" | "milestone" | "history">("today");
  const [now, setNow] = useState(Date.now());
  const [violationType, setViolationType] = useState<AvoidanceViolationType>("tool_optimization");
  const [trained, setTrained] = useState(false);
  const [activity, setActivity] = useState("");
  const [intendedTask, setIntendedTask] = useState("");
  const [parked, setParked] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState(0);
  const [timerType, setTimerType] = useState<AvoidanceTimerType>("optimization");
  const [timerTopic, setTimerTopic] = useState("");
  const [debtOutput, setDebtOutput] = useState("");
  const [planTitle, setPlanTitle] = useState("");
  const [planRole, setPlanRole] = useState<"main" | "support">("main");
  const [checkTitle, setCheckTitle] = useState("");
  const [ideaTitle, setIdeaTitle] = useState("");
  const [ideaProblem, setIdeaProblem] = useState("");
  const [ideaContext, setIdeaContext] = useState("");
  const [executionOutput, setExecutionOutput] = useState("");
  const [milestone, setMilestone] = useState({ projectName: "", whyOld: "", completionStandard: "", plannedDate: "" });
  const [milestoneEvidence, setMilestoneEvidence] = useState("");
  const [stopDraft, setStopDraft] = useState({ pausedResearch: "", forbiddenProjects: "", sevenDayOutput: "" });
  const dateKey = localDateKey(new Date(now));

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const validEvents = useMemo(() => data?.events.filter((event) => event.status === "valid") ?? [], [data]);
  const todayEvents = validEvents.filter((event) => event.dateKey === dateKey);
  const openDebts = data?.debts.filter((debt) => !["completed", "invalid"].includes(debt.status)) ?? [];
  const activeTimer = data?.timers.find((timer) => !timer.stoppedAt && !timer.invalidAt);
  const activeDebt = openDebts[openDebts.length - 1];
  const mainTask = rewards?.mainTasks.find((task) => task.dateKey === dateKey);
  const todayLedger = rewards?.ledger.filter((entry) => entry.dateKey === dateKey) ?? [];
  const gameFrozen = openDebts.length > 0 || (data?.stopLists.some((item) => !item.completedAt && now > dateValue(item.dueAt).getTime()) ?? false);

  const elapsedFor = (type: AvoidanceTimerType, topicKey = "") => {
    if (!data) return 0;
    return data.timers
      .filter((timer) => timer.dateKey === dateKey && timer.type === type && !timer.invalidAt && (!topicKey || timer.topicKey === topicKey))
      .reduce((sum, timer) => sum + minutesBetween(timer.startedAt, timer.stoppedAt ?? new Date(now)), 0);
  };
  const activeElapsed = activeTimer ? elapsedFor(activeTimer.type, activeTimer.type === "research" ? activeTimer.topicKey : "") : 0;
  const timerLimit = activeTimer?.type === "optimization" ? 30 : activeTimer?.type === "research" ? 20 : 30;

  const notify = (message: string) => {
    toast(message);
    document.title = `⚠ ${message}`;
    window.setTimeout(() => { document.title = "日常管理"; }, 8000);
    if ("Notification" in window && Notification.permission === "granted") new Notification("执行防逃避", { body: message });
    try {
      const audio = new AudioContext();
      const oscillator = audio.createOscillator();
      oscillator.connect(audio.destination);
      oscillator.start();
      oscillator.stop(audio.currentTime + 0.15);
    } catch { /* 页面提醒仍然有效 */ }
  };

  const createViolation = async (automaticType?: AvoidanceViolationType) => {
    const type = automaticType ?? violationType;
    if (!automaticType && !intendedTask.trim()) return toast("先写本应推进的任务。");
    const eventId = uid();
    const debtId = uid();
    const createdAt = new Date();
    const penalty = penaltyFor(type, trained);
    await db.transaction("rw", db.avoidanceEvents, db.avoidanceDebts, db.ideaParking, async () => {
      await db.avoidanceEvents.add({
        legacyId: eventId, dateKey, createdAt, discoveredAt: createdAt, primaryType: type, matchedTypes: [type],
        activity: automaticType ? activeTimer?.topic ?? timerLabels[activeTimer?.type ?? "optimization"] : activity,
        intendedTask, estimatedMinutes: automaticType ? Math.ceil(activeElapsed) : estimatedMinutes,
        parkedOrClosed: parked, status: "valid", correctionReason: "", penaltyId: debtId,
      });
      await db.avoidanceDebts.add({
        legacyId: debtId, dateKey, createdAt, sourceEventId: eventId, type: penalty,
        requiredSegments: 1, completedSegments: 0, startDeadlineAt: new Date(createdAt.getTime() + 10 * 60_000),
        dueAt: null, startedAt: null, segmentEndsAt: null, status: "pending", outputs: [],
      });
      if (type === "new_project" && parked.trim()) await db.ideaParking.add({
        legacyId: uid(), createdAt, title: parked, problem: "", context: "由开新坑截停自动进入停车场",
        expectedBenefit: "", estimatedCost: "", replacesTask: "", status: "cooling", approvedAt: null, resistedRewardedAt: null,
      });
    });
    if (activeTimer?.id) await db.avoidanceTimers.update(activeTimer.id, { stoppedAt: createdAt });
    setActivity(""); setIntendedTask(""); setParked(""); setEstimatedMinutes(0);
    notify(`已截停：${violationLabels[type]}。10分钟内开始处罚。`);
  };

  useEffect(() => {
    if (!activeTimer || activeTimer.type === "main_focus" || activeElapsed <= timerLimit + 2) return;
    if (todayEvents.some((event) => event.activity === activeTimer.topic && event.discoveredAt >= activeTimer.startedAt)) return;
    void createViolation(activeTimer.type === "research" ? "repeated_research" : "tool_optimization");
  }, [activeElapsed, activeTimer, timerLimit]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    for (const debt of openDebts) {
      if (debt.status === "pending" && debt.startDeadlineAt && now > dateValue(debt.startDeadlineAt).getTime()) {
        void db.avoidanceDebts.update(debt.id!, { type: "focus_60", requiredSegments: 2, status: "overdue" });
      } else if (debt.status === "running" && debt.segmentEndsAt && now >= dateValue(debt.segmentEndsAt).getTime()) {
        void db.avoidanceDebts.update(debt.id!, { status: "review" });
        notify("处罚时间已到，请提交实际产出。");
      }
    }
  }, [now]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!data) return;
    const dates = [...new Set(validEvents.map((event) => event.dateKey))].sort().reverse();
    if (dates.length < 3) return;
    const cursor = new Date(`${dates[0]}T12:00:00`);
    const consecutive = dates.slice(0, 3).every((key, index) => {
      const expected = new Date(cursor);
      expected.setDate(expected.getDate() - index);
      return localDateKey(expected) === key;
    });
    const alreadyIssued = data.stopLists.some((item) => localDateKey(dateValue(item.createdAt)) === dates[0]);
    if (consecutive && !alreadyIssued) void db.stopLists.add({
      legacyId: uid(), createdAt: new Date(), dueAt: new Date(Date.now() + 24 * 60 * 60_000),
      pausedResearch: "", forbiddenProjects: "", sevenDayOutput: "", completedAt: null,
    });
  }, [data, validEvents]);

  const startTimer = async () => {
    if (activeTimer) return toast("已有专注计时器运行，先结束它。");
    if (timerType === "research" && !timerTopic.trim()) return toast("先写要研究的具体问题。");
    if (timerType === "optimization" && openDebts.length) return toast("处罚或补偿债务未清空，不能优化系统。");
    if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission();
    await db.avoidanceTimers.add({
      legacyId: uid(), dateKey, createdAt: new Date(), type: timerType,
      topicKey: timerType === "research" ? timerTopic.trim().toLowerCase() : timerType,
      topic: timerTopic.trim() || timerLabels[timerType], startedAt: new Date(), stoppedAt: null,
      invalidAt: null, correctionReason: "",
    });
  };

  const startDebt = async () => {
    if (!activeDebt) return;
    await db.avoidanceDebts.update(activeDebt.id!, {
      status: "running", startedAt: activeDebt.startedAt ?? new Date(), segmentEndsAt: new Date(Date.now() + 30 * 60_000),
    });
  };

  const completeDebtSegment = async (failed = false) => {
    if (!activeDebt) return;
    if (!failed && !debtOutput.trim()) return toast("必须填写实际产出或训练内容。");
    if (failed) {
      await db.avoidanceDebts.update(activeDebt.id!, {
        type: "focus_60", requiredSegments: 2, completedSegments: 0, status: "pending",
        startDeadlineAt: new Date(Date.now() + 10 * 60_000), startedAt: null, segmentEndsAt: null, outputs: [],
      });
      return toast("处罚失败，已转为两个不计分的主线番茄钟。");
    }
    const completed = activeDebt.completedSegments + 1;
    await db.avoidanceDebts.update(activeDebt.id!, {
      completedSegments: completed, outputs: [...activeDebt.outputs, debtOutput.trim()],
      status: completed >= activeDebt.requiredSegments ? "completed" : "pending",
      startDeadlineAt: completed >= activeDebt.requiredSegments ? null : new Date(Date.now() + 10 * 60_000),
      segmentEndsAt: null,
    });
    setDebtOutput("");
    toast(completed >= activeDebt.requiredSegments ? "处罚债务已清偿。" : "本段完成，继续下一段。");
  };

  const createPlan = async () => {
    if (!planTitle.trim()) return;
    const activePlans = data?.plans.filter((plan) => plan.status === "active") ?? [];
    if (activePlans.length >= 2 || activePlans.some((plan) => plan.role === planRole)) return toast("进行中项目最多两个，且主线/辅助各一个。");
    await db.executionPlans.add({
      legacyId: uid(), createdAt: new Date(), updatedAt: new Date(), title: planTitle.trim(), role: planRole,
      status: "active", budgetMinutes: 30, pauseReason: "", resumeCondition: "", reviewAt: null,
      abandonedReason: "", investedCost: "", retainedOutput: "", slotAvailableAt: null,
    });
    setPlanTitle("");
  };

  const addChecklist = async (planId: string) => {
    if (!checkTitle.trim()) return;
    const current = data?.checklist.filter((item) => item.planId === planId && !item.removedAt) ?? [];
    if (current.length >= 10) return toast("每个阶段最多10个有效清单项。");
    await db.executionChecklist.add({
      legacyId: uid(), planId, createdAt: new Date(), updatedAt: new Date(),
      title: checkTitle.trim(), completedAt: null, removedAt: null, changeReason: "",
    });
    setCheckTitle("");
  };

  const addIdea = async () => {
    if (!ideaTitle.trim()) return;
    await db.ideaParking.add({
      legacyId: uid(), createdAt: new Date(), title: ideaTitle.trim(), problem: ideaProblem.trim(), context: ideaContext.trim(),
      expectedBenefit: "", estimatedCost: "", replacesTask: "", status: "cooling", approvedAt: null, resistedRewardedAt: null,
    });
    setIdeaTitle(""); setIdeaProblem(""); setIdeaContext("");
  };

  const reward = async (type: "daily_plan" | "resisted_optimization" | "old_backlog", sourceId: string, pointsHalf: number, note: string) => {
    const constructionId = uid();
    await db.transaction("rw", db.constructionRecords, db.pointLedger, async () => {
      await db.constructionRecords.add({
        legacyId: constructionId, dateKey, createdAt: new Date(), occurredAt: new Date(), endedAt: new Date(),
        type, source: "manual", sourceId, output: note, integrityConfirmed: true, status: "completed",
        pointsHalf, pointsReason: note, lockedAt: null,
      });
      await db.pointLedger.add({
        legacyId: uid(), dateKey, createdAt: new Date(), amountHalf: pointsHalf, kind: "earn",
        sourceType: type, sourceId: constructionId, note,
      });
    });
  };

  const claimDailyPlan = async () => {
    if (!mainTask?.completedAt) return toast("先完成今日最低主线。");
    if (todayLedger.some((entry) => entry.sourceType === "daily_plan")) return toast("今日计划奖励已经领取。");
    await reward("daily_plan", mainTask.legacyId, 2, "完成今日最低主线");
    toast("完成计划 +1分。");
  };

  const claimResisted = async (ideaId: number, ideaLegacyId: string) => {
    if (!executionOutput.trim()) return toast("填写25—30分钟直接执行产生的成果。");
    const count = todayLedger.filter((entry) => entry.sourceType === "resisted_optimization").length;
    if (count >= 2) return toast("今日克制优化奖励已达2次上限。");
    await reward("resisted_optimization", ideaLegacyId, 1, executionOutput.trim());
    await db.ideaParking.update(ideaId, { resistedRewardedAt: new Date() });
    setExecutionOutput("");
    toast("忍住优化并直接执行 +0.5分。");
  };

  const registerMilestone = async () => {
    if (!milestone.projectName.trim() || !milestone.completionStandard.trim()) return toast("填写项目和明确完成标准。");
    await db.backlogMilestones.add({
      legacyId: uid(), createdAt: new Date(), ...milestone, evidence: "", completedAt: null, rewardGrantedAt: null,
    });
    setMilestone({ projectName: "", whyOld: "", completionStandard: "", plannedDate: "" });
  };

  const completeMilestone = async (id: number, legacyId: string, createdAt: Date | string) => {
    if (Date.now() - dateValue(createdAt).getTime() < 24 * 60 * 60_000) return toast("旧坑里程碑必须至少提前24小时登记。");
    if (!milestoneEvidence.trim()) return toast("填写可验证产出。");
    const weekAgo = Date.now() - 7 * 24 * 60 * 60_000;
    if (data?.milestones.some((item) => item.rewardGrantedAt && dateValue(item.rewardGrantedAt).getTime() > weekAgo)) return toast("7天内已经领取过一次旧坑奖励。");
    await reward("old_backlog", legacyId, 4, milestoneEvidence.trim());
    await db.backlogMilestones.update(id, { evidence: milestoneEvidence.trim(), completedAt: new Date(), rewardGrantedAt: new Date() });
    setMilestoneEvidence("");
    toast("旧坑里程碑完成 +2分。");
  };

  const exportData = () => {
    if (!data) return;
    const payload = JSON.stringify({ execution_avoidance: data }, null, 2);
    const url = URL.createObjectURL(new Blob([payload], { type: "application/json" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `execution-avoidance-${dateKey}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  if (!data || !rewards) return <Card><p>正在读取执行防逃避数据……</p></Card>;

  const activePlans = data.plans.filter((plan) => plan.status === "active");
  return <section className="avoidance-module">
    <div className="avoidance-heading">
      <div>
        <p className="workspace-eyebrow">EXECUTION OVER OPTIMIZATION</p>
        <h2>执行防逃避</h2>
        <p>任何新想法先进入停车场。当前方案执行达到80%之前，不寻找新方案。</p>
      </div>
      <span className={`avoidance-lock ${gameFrozen ? "locked" : ""}`}>{gameFrozen ? "游戏冻结" : "游戏可按原规则兑换"}</span>
    </div>
    <div className="avoidance-tabs" role="tablist">
      {([["today", "今日截停"], ["plan", "80%执行"], ["parking", "想法停车场"], ["milestone", "旧坑奖励"], ["history", "记录"] ] as const).map(([key, label]) =>
        <button key={key} className={tab === key ? "active" : ""} onClick={() => setTab(key)}>{label}</button>)}
    </div>

    {tab === "today" && <div className="avoidance-grid">
      <Card>
        <CardHeader title="立即截停" subtitle="先生成处罚，复盘可以稍后补充。" />
        <select className="rumination-input" value={violationType} onChange={(event) => setViolationType(event.target.value as AvoidanceViolationType)}>
          {Object.entries(violationLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
        <input className="rumination-input" value={intendedTask} onChange={(event) => setIntendedTask(event.target.value)} placeholder="本应推进什么？" />
        <input className="rumination-input" value={activity} onChange={(event) => setActivity(event.target.value)} placeholder="刚才在做什么？（可稍后补）" />
        <input className="rumination-input" type="number" min="0" value={estimatedMinutes} onChange={(event) => setEstimatedMinutes(Number(event.target.value))} placeholder="大约持续多久" />
        <input className="rumination-input" value={parked} onChange={(event) => setParked(event.target.value)} placeholder="已经关闭或放入停车场的内容" />
        {violationType === "repeated_research" && <label className="rumination-check"><input type="checkbox" checked={trained} onChange={() => setTrained(!trained)} />今天已经训练或当前不方便去健身房</label>}
        <Button accent="purple" onClick={() => void createViolation()}>立即截停并生成处罚</Button>
      </Card>
      <Card>
        <CardHeader title="受限计时" subtitle="优化每日30分钟；同一问题研究每日20分钟，另有2分钟安全收尾。" />
        {activeTimer ? <>
          <div className={`avoidance-clock ${activeElapsed >= timerLimit ? "warning" : ""}`}>{fmt(Math.floor(activeElapsed * 60))}</div>
          <p><strong>{timerLabels[activeTimer.type]}</strong> · {activeTimer.topic}</p>
          <p className="rumination-note">{activeElapsed >= timerLimit ? "额度已到，只能保存、写状态并关闭。超过2分钟自动处罚。" : `剩余约 ${Math.ceil(timerLimit - activeElapsed)} 分钟`}</p>
          <Button variant="secondary" onClick={() => void db.avoidanceTimers.update(activeTimer.id!, { stoppedAt: new Date() })}>结束计时</Button>
        </> : <>
          <select className="rumination-input" value={timerType} onChange={(event) => setTimerType(event.target.value as AvoidanceTimerType)}>
            <option value="optimization">系统优化（每日30分钟）</option>
            <option value="research">方法研究（同一问题20分钟）</option>
            <option value="main_focus">主线执行（30分钟）</option>
          </select>
          <input className="rumination-input" value={timerTopic} onChange={(event) => setTimerTopic(event.target.value)} placeholder={timerType === "research" ? "要研究的具体问题" : "本次内容"} />
          <Button variant="secondary" onClick={() => void startTimer()}>启动计时</Button>
        </>}
      </Card>
      {activeDebt && <Card className="avoidance-debt">
        <CardHeader title="当前处罚债务" subtitle={penaltyLabels[activeDebt.type]} />
        <p>进度：{activeDebt.completedSegments}/{activeDebt.requiredSegments} 段</p>
        {activeDebt.status === "running" && activeDebt.segmentEndsAt && <div className="avoidance-clock">{fmt(Math.max(0, Math.ceil((dateValue(activeDebt.segmentEndsAt).getTime() - now) / 1000)))}</div>}
        {["pending", "overdue"].includes(activeDebt.status) && <Button accent="purple" onClick={() => void startDebt()}>开始本段处罚</Button>}
        {activeDebt.status === "review" && <>
          <textarea className="rumination-input" value={debtOutput} onChange={(event) => setDebtOutput(event.target.value)} placeholder="实际产出或训练内容" />
          <div className="rumination-actions"><Button accent="purple" onClick={() => void completeDebtSegment()}>提交本段结果</Button><Button variant="secondary" onClick={() => void completeDebtSegment(true)}>未完成/敷衍</Button></div>
        </>}
      </Card>}
      <Card>
        <CardHeader title="今日状态" />
        <div className="avoidance-summary">
          <div><strong>{todayEvents.length}</strong><span>今日违规</span></div>
          <div><strong>{openDebts.length}</strong><span>未清债务</span></div>
          <div><strong>{Math.round(elapsedFor("optimization"))}</strong><span>优化分钟</span></div>
        </div>
        <Button variant="secondary" onClick={() => void claimDailyPlan()} disabled={!mainTask?.completedAt}>领取完成计划 +1分</Button>
      </Card>
      {data.stopLists.filter((item) => !item.completedAt).map((item) => <Card key={item.legacyId} className="avoidance-debt">
        <CardHeader title="连续3天升级：停止清单" subtitle="24小时内完成，不计积分。" />
        <input className="rumination-input" value={stopDraft.pausedResearch} onChange={(e) => setStopDraft({ ...stopDraft, pausedResearch: e.target.value })} placeholder="暂停研究的问题" />
        <input className="rumination-input" value={stopDraft.forbiddenProjects} onChange={(e) => setStopDraft({ ...stopDraft, forbiddenProjects: e.target.value })} placeholder="禁止开启的新坑" />
        <input className="rumination-input" value={stopDraft.sevenDayOutput} onChange={(e) => setStopDraft({ ...stopDraft, sevenDayOutput: e.target.value })} placeholder="未来7天唯一主线产出" />
        <Button accent="purple" onClick={() => {
          if (!stopDraft.pausedResearch || !stopDraft.forbiddenProjects || !stopDraft.sevenDayOutput) return toast("停止清单三项都要填写。");
          void db.stopLists.update(item.id!, { ...stopDraft, completedAt: new Date() });
        }}>完成停止清单</Button>
      </Card>)}
    </div>}

    {tab === "plan" && <div className="avoidance-stack">
      <Card>
        <CardHeader title="当前项目" subtitle="同时最多一个主线项目和一个辅助项目。" />
        <div className="avoidance-inline">
          <input className="rumination-input" value={planTitle} onChange={(e) => setPlanTitle(e.target.value)} placeholder="项目名称" />
          <select className="rumination-input" value={planRole} onChange={(e) => setPlanRole(e.target.value as "main" | "support")}><option value="main">主线项目</option><option value="support">辅助项目</option></select>
          <Button accent="purple" onClick={() => void createPlan()}>创建</Button>
        </div>
      </Card>
      {activePlans.map((plan) => {
        const items = data.checklist.filter((item) => item.planId === plan.legacyId && !item.removedAt);
        const complete = items.filter((item) => item.completedAt).length;
        const progress = items.length ? Math.round(complete / items.length * 100) : 0;
        return <Card key={plan.legacyId}>
          <CardHeader title={plan.title} subtitle={`${plan.role === "main" ? "主线" : "辅助"} · ${complete}/${items.length} · ${progress}%`} />
          <div className="avoidance-progress"><span style={{ width: `${progress}%` }} /></div>
          <p className={progress >= 80 ? "avoidance-pass" : "rumination-note"}>{progress >= 80 ? "已获得优化评审资格，不代表自动换方案。" : "达到80%前，不换工具、不换路线、不做无关重构。"}</p>
          <div className="avoidance-checklist">{items.map((item) => <label key={item.legacyId} className="rumination-check">
            <input type="checkbox" checked={!!item.completedAt} onChange={() => void db.executionChecklist.update(item.id!, { completedAt: item.completedAt ? null : new Date(), updatedAt: new Date() })} />{item.title}
          </label>)}</div>
          <div className="avoidance-inline"><input className="rumination-input" value={checkTitle} onChange={(e) => setCheckTitle(e.target.value)} placeholder="新增阶段清单项" /><Button variant="secondary" onClick={() => void addChecklist(plan.legacyId)}>添加</Button></div>
          <Button variant="ghost" onClick={() => void db.executionPlans.update(plan.id!, { status: "paused", pauseReason: "用户主动暂停", reviewAt: new Date(Date.now() + 24 * 60 * 60_000), slotAvailableAt: new Date(Date.now() + 24 * 60 * 60_000), updatedAt: new Date() })}>暂停项目（24小时冷静期）</Button>
        </Card>;
      })}
    </div>}

    {tab === "parking" && <div className="avoidance-stack">
      <Card>
        <CardHeader title="想法停车场" subtitle="记录不违规；至少冷却72小时后才能评审。" />
        <input className="rumination-input" value={ideaTitle} onChange={(e) => setIdeaTitle(e.target.value)} placeholder="新想法" />
        <input className="rumination-input" value={ideaProblem} onChange={(e) => setIdeaProblem(e.target.value)} placeholder="它想解决什么问题？" />
        <input className="rumination-input" value={ideaContext} onChange={(e) => setIdeaContext(e.target.value)} placeholder="当时的上下文" />
        <Button accent="purple" onClick={() => void addIdea()}>放入停车场</Button>
      </Card>
      {data.parking.map((idea) => {
        const coolingHours = Math.max(0, 72 - Math.floor((now - dateValue(idea.createdAt).getTime()) / 3_600_000));
        return <Card key={idea.legacyId}>
          <CardHeader title={idea.title} subtitle={coolingHours ? `冷却中，还剩约${coolingHours}小时` : idea.status === "approved" ? "已批准" : "可进入评审"} />
          <p>{idea.problem || idea.context || "未补充说明"}</p>
          {!idea.resistedRewardedAt && <><textarea className="rumination-input" value={executionOutput} onChange={(e) => setExecutionOutput(e.target.value)} placeholder="关闭想法后，25—30分钟旧任务产生了什么？" /><Button variant="secondary" onClick={() => void claimResisted(idea.id!, idea.legacyId)}>确认直接执行 +0.5分</Button></>}
          {!coolingHours && idea.status === "cooling" && <Button variant="ghost" onClick={() => {
            const eligible = activePlans.some((plan) => {
              const items = data.checklist.filter((item) => item.planId === plan.legacyId && !item.removedAt);
              return items.length && items.filter((item) => item.completedAt).length / items.length >= .8;
            });
            if (!eligible || !mainTask?.completedAt || openDebts.length) return toast("需同时满足80%进度、今日主线完成和债务清空。");
            void db.ideaParking.update(idea.id!, { status: "approved", approvedAt: new Date() });
          }}>通过评审</Button>}
        </Card>;
      })}
    </div>}

    {tab === "milestone" && <div className="avoidance-stack">
      <Card>
        <CardHeader title="登记旧坑里程碑" subtitle="至少提前24小时登记；全部验收后+2分，每7天最多一次。" />
        <input className="rumination-input" value={milestone.projectName} onChange={(e) => setMilestone({ ...milestone, projectName: e.target.value })} placeholder="项目名称" />
        <input className="rumination-input" value={milestone.whyOld} onChange={(e) => setMilestone({ ...milestone, whyOld: e.target.value })} placeholder="为什么属于旧坑？" />
        <textarea className="rumination-input" value={milestone.completionStandard} onChange={(e) => setMilestone({ ...milestone, completionStandard: e.target.value })} placeholder="明确完成标准" />
        <input className="rumination-input" type="date" value={milestone.plannedDate} onChange={(e) => setMilestone({ ...milestone, plannedDate: e.target.value })} />
        <Button accent="purple" onClick={() => void registerMilestone()}>登记里程碑</Button>
      </Card>
      {data.milestones.map((item) => <Card key={item.legacyId}>
        <CardHeader title={item.projectName} subtitle={item.completedAt ? "已完成并锁定" : item.completionStandard} />
        {!item.completedAt && <><textarea className="rumination-input" value={milestoneEvidence} onChange={(e) => setMilestoneEvidence(e.target.value)} placeholder="可验证产出" /><Button variant="secondary" onClick={() => void completeMilestone(item.id!, item.legacyId, item.createdAt)}>验收完成 +2分</Button></>}
        {item.evidence && <p>产出：{item.evidence}</p>}
      </Card>)}
    </div>}

    {tab === "history" && <Card>
      <CardHeader title="最近记录" subtitle="有效记录不可删除；误报只能注明原因。" />
      <Button variant="secondary" onClick={exportData}>导出本模块数据</Button>
      <div className="avoidance-history">{data.events.map((event) => <div key={event.legacyId}>
        <strong>{violationLabels[event.primaryType]}</strong>
        <span>{dateValue(event.createdAt).toLocaleString()} · {event.status === "valid" ? "有效" : `误报：${event.correctionReason}`}</span>
        <p>{event.intendedTask || event.activity || "快速截停"}</p>
        {event.status === "valid" && <Button variant="ghost" onClick={() => {
          const reason = window.prompt("填写误报原因");
          if (reason?.trim()) void db.avoidanceEvents.update(event.id!, { status: "invalid", correctionReason: reason.trim() });
        }}>标记误报</Button>}
      </div>)}</div>
    </Card>}
  </section>;
}
