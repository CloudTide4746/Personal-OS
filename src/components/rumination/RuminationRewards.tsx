import { useEffect, useState } from "react";
import { db } from "../../lib/db";
import {
  CONSTRUCTION_LABELS, DAILY_CAPS, POINTS_HALF, creditedCount, halfToPoints,
  localDateKey, ordinaryMinutesUsed, previousDateKey, runtimeGameStatus,
} from "../../lib/rumination-rewards";
import { useExecutionAvoidance, useRuminationRecords, useRuminationRewards } from "../../hooks/useDB";
import type { ConstructionType, GameSession, RewardCoupon } from "../../types";
import { useUIStore } from "../../stores/uiStore";
import { Button } from "../ui/Button";
import { Card, CardHeader } from "../ui/Card";

const pad = (value: number) => String(value).padStart(2, "0");
const clock = (seconds: number) => `${pad(Math.floor(seconds / 60))}:${pad(seconds % 60)}`;
const newId = () => crypto.randomUUID();

export function RuminationRewards() {
  const data = useRuminationRewards();
  const avoidance = useExecutionAvoidance();
  const rumination = useRuminationRecords() ?? [];
  const showToast = useUIStore((state) => state.showToast);
  const [now, setNow] = useState(Date.now());
  const [section, setSection] = useState<"build" | "game" | "progress">("build");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskStandard, setTaskStandard] = useState("");
  const [taskOutput, setTaskOutput] = useState("");
  const [buildType, setBuildType] = useState<"focus" | "gym" | "cardio" | "social">("focus");
  const [buildStart, setBuildStart] = useState("");
  const [buildDuration, setBuildDuration] = useState("30");
  const [buildOutput, setBuildOutput] = useState("");
  const [integrity, setIntegrity] = useState(false);
  const [milestoneText, setMilestoneText] = useState("");
  const [milestoneBudget, setMilestoneBudget] = useState("");

  const today = localDateKey(new Date(now));
  const yesterday = previousDateKey(new Date(now));
  const mainTask = data?.mainTasks.find((task) => task.dateKey === today);
  const normalMinutes = ordinaryMinutesUsed(data?.games ?? [], today);
  const completedToday = (type: ConstructionType) => (data?.construction ?? []).some(
    (record) => record.dateKey === today && record.type === type && record.status === "completed"
  );
  const mainTaskBonus = mainTask?.completedAt ? 30 : 0;
  const trainingBonus = completedToday("gym") || completedToday("cardio") ? 20 : 0;
  const socialBonus = completedToday("social") ? 20 : 0;
  const reviewBonus = (data?.reviews ?? []).some((review) => review.dateKey === today && review.noGiveUpConfirmed) ? 10 : 0;
  const cutBonus = completedToday("cut") ? 10 : 0;
  const bonusMinutes = Math.min(90, mainTaskBonus + trainingBonus + socialBonus + reviewBonus + cutBonus);
  const dailyAllowance = 30 + bonusMinutes;
  const remainingMinutes = Math.max(0, dailyAllowance - normalMinutes);
  const activeGame = data?.games.find((game) => game.dateKey === today && ["running", "awaiting_stop"].includes(runtimeGameStatus(game, new Date(now))));
  const unresolved = rumination.some((record) => ["pending", "running", "review", "escalated"].includes(record.status));
  const pausedToday = (data?.games ?? []).some((game) => game.dateKey === yesterday && runtimeGameStatus(game, new Date(now)) === "lost_control");
  const validCoupons = (data?.coupons ?? []).filter((coupon) =>
    !coupon.usedAt && new Date(coupon.validFrom) <= new Date(now) && new Date(coupon.expiresAt) >= new Date(now)
  );

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!data) return;
    for (const game of data.games) {
      const status = runtimeGameStatus(game, new Date(now));
      if (status !== game.status) void db.gameSessions.update(game.id!, { status });
      if (status === "awaiting_stop" && game.status === "running") {
        document.title = "⏰ 游戏时间结束";
        if (Notification.permission === "granted") void new Notification("游戏时间结束", { body: "到点停止，不采用“再赢一局”。" });
        try {
          const context = new AudioContext();
          const oscillator = context.createOscillator();
          oscillator.connect(context.destination);
          oscillator.start();
          oscillator.stop(context.currentTime + 0.35);
        } catch { /* 浏览器可能禁止自动播放，页面提醒仍然有效。 */ }
      }
    }
  }, [data, now]);

  const successfulCuts = rumination.filter((record) => record.kind === "cut").length;
  useEffect(() => {
    if (!data) return;
    for (const threshold of [10, 20] as const) {
      if (successfulCuts >= threshold && !data.milestones.some((item) => item.threshold === threshold)) {
        void db.rewardMilestones.add({
          legacyId: newId(), threshold, unlockedAt: new Date(),
          title: threshold === 10 ? "去做一次喜欢的线下活动" : "买一件预算内、确实有用的东西",
          budget: "", outcome: "", completedAt: null,
        });
      }
    }
  }, [data, successfulCuts]);

  const saveMainTask = async () => {
    if (!taskTitle.trim() || !taskStandard.trim()) return showToast("请填写主线任务和可验证完成标准。");
    if (mainTask?.lockedAt) return showToast("今日主线已经锁定。");
    if (mainTask) {
      await db.dailyMainTasks.update(mainTask.id!, {
        title: taskTitle, completionStandard: taskStandard, updatedAt: new Date(),
        changeLog: [...mainTask.changeLog, { changedAt: new Date(), previousTitle: mainTask.title, previousStandard: mainTask.completionStandard }],
      });
    } else {
      await db.dailyMainTasks.add({
        legacyId: newId(), dateKey: today, createdAt: new Date(), updatedAt: new Date(),
        title: taskTitle, completionStandard: taskStandard, completedAt: null, output: "", lockedAt: null, changeLog: [],
      });
    }
    setTaskTitle(""); setTaskStandard(""); showToast("今日最低主线已保存。");
  };

  const completeMainTask = async () => {
    if (!mainTask || !taskOutput.trim()) return showToast("请填写可验证的实际产出。");
    await db.dailyMainTasks.update(mainTask.id!, { completedAt: new Date(), output: taskOutput, lockedAt: new Date(), updatedAt: new Date() });
    setTaskOutput(""); showToast("今日最低主线已完成，游戏兑换门槛已解锁。");
  };

  const addConstruction = async (
    type: ConstructionType,
    output: string,
    occurredAt: Date,
    source: "manual" | "delayed" = "manual",
    durationMinutes?: number,
  ) => {
    if (!data || !mainTask) return showToast("先定义今日最低主线任务，才能开始累计建设积分。");
    const count = creditedCount(data.construction, type, today);
    const pointsHalf = count < DAILY_CAPS[type] ? POINTS_HALF[type] : 0;
    const legacyId = newId();
    await db.transaction("rw", db.constructionRecords, db.pointLedger, async () => {
      await db.constructionRecords.add({
        legacyId, dateKey: today, createdAt: new Date(), occurredAt,
        endedAt: durationMinutes ? new Date(occurredAt.getTime() + durationMinutes * 60_000) : null,
        type, source, sourceId: null, output, integrityConfirmed: true, status: "completed",
        pointsHalf, pointsReason: pointsHalf ? "在每日计分上限内" : "已达到该行为的每日计分上限", lockedAt: null,
      });
      if (pointsHalf) await db.pointLedger.add({
        legacyId: newId(), dateKey: today, createdAt: new Date(), amountHalf: pointsHalf,
        kind: "earn", sourceType: type, sourceId: legacyId, note: CONSTRUCTION_LABELS[type],
      });
    });
    if (type === "social") showToast("主动社交已记录，今日游戏额度 +20 分钟。");
    else showToast(pointsHalf ? `建设完成，+${halfToPoints(pointsHalf)} 分。` : "已记录，但该行为今日已达到计分上限。");
  };

  const registerBuild = async () => {
    const durationMinutes = Number(buildDuration);
    if (!buildOutput.trim() || !integrity || !Number.isFinite(durationMinutes) || durationMinutes <= 0 || (buildType !== "social" && !buildStart)) return showToast("填写时长、实际产出并完成诚信确认。");
    if (buildType === "social") {
      await addConstruction("social", buildOutput, new Date(Date.now() - durationMinutes * 60_000), "manual", durationMinutes);
      setBuildOutput(""); setBuildStart(""); setBuildDuration("30"); setIntegrity(false);
      return;
    }
    const [hour, minute] = buildStart.split(":").map(Number);
    const occurredAt = new Date();
    occurredAt.setHours(hour, minute, 0, 0);
    const endedAt = new Date(occurredAt.getTime() + durationMinutes * 60_000);
    if (endedAt > new Date()) return showToast("只能登记已经完成的时段。");
    const overlaps = (data?.construction ?? []).some((record) => {
      if (record.dateKey !== today || !record.endedAt || record.status === "reversed") return false;
      return occurredAt < new Date(record.endedAt) && endedAt > new Date(record.occurredAt);
    });
    if (overlaps) return showToast("该时间段已登记其他建设行为。");
    await addConstruction(buildType, buildOutput, occurredAt, "manual", durationMinutes);
    setBuildOutput(""); setBuildStart(""); setBuildDuration("30"); setIntegrity(false);
  };

  const reverseConstruction = async (legacyId: string) => {
    const record = data?.construction.find((item) => item.legacyId === legacyId);
    if (!record || record.source !== "manual" || record.lockedAt) return showToast("该记录已锁定，不能撤销。");
    await db.transaction("rw", db.constructionRecords, db.pointLedger, async () => {
      await db.constructionRecords.update(record.id!, { status: "reversed", pointsReason: "用户在兑换前撤销" });
      if (record.pointsHalf) await db.pointLedger.add({
        legacyId: newId(), dateKey: today, createdAt: new Date(), amountHalf: -record.pointsHalf,
        kind: "reverse", sourceType: record.type, sourceId: record.legacyId, note: `撤销：${CONSTRUCTION_LABELS[record.type]}`,
      });
    });
    showToast("记录已撤销，积分同步扣回。");
  };

  const addMealPending = async () => {
    if (!mainTask) return showToast("先定义今日最低主线任务。");
    if ((data?.construction ?? []).some((record) => record.type === "meal" && record.dateKey === today && record.status !== "reversed")) return showToast("今天已经登记过减脂餐。");
    await db.constructionRecords.add({
      legacyId: newId(), dateKey: today, createdAt: new Date(), occurredAt: new Date(), endedAt: null,
      type: "meal", source: "manual", sourceId: null, output: "正常吃够蛋白质和主食",
      integrityConfirmed: true, status: "pending_confirmation", pointsHalf: 0, pointsReason: "次日上午确认后结算", lockedAt: null,
    });
    showToast("减脂餐已登记，明天中午12点前确认没有补吃高热量零食。");
  };

  const settlePrevious = async (type: "meal" | "night") => {
    if (new Date(now).getHours() >= 12) return showToast("延迟确认只开放到中午12点。");
    if (!mainTask) return showToast("先定义今天的最低主线任务。");
    if (type === "night" && rumination.some((record) =>
      localDateKey(new Date(record.createdAt)) === yesterday &&
      (record.triggers.includes("self_attack") || record.triggers.includes("old_records"))
    )) return showToast("昨晚已有攻击自己或翻旧记录的违规，不能领取守夜积分。");
    if (type === "meal") {
      const pending = data?.construction.find((record) => record.dateKey === yesterday && record.type === "meal" && record.status === "pending_confirmation");
      if (!pending) return showToast("昨晚没有待确认的减脂餐。");
      await db.constructionRecords.update(pending.id!, { status: "completed", integrityConfirmed: true, pointsReason: "次日确认完成" });
    }
    await addConstruction(type, type === "meal" ? "确认昨日餐后没有补吃高热量零食" : "昨晚没有因此熬夜、翻记录或攻击自己", new Date(), "delayed");
  };

  const startGame = async (minutes: number, coupon?: RewardCoupon) => {
    if (!data) return;
    if (avoidance?.debts.some((debt) => !["completed", "invalid"].includes(debt.status)) ||
      avoidance?.stopLists.some((item) => !item.completedAt && new Date(item.dueAt).getTime() < now)) {
      return showToast("执行防逃避处罚、补偿或停止清单尚未清偿，游戏兑换已冻结。");
    }
    if (unresolved) return showToast("先完成所有处罚与补偿任务。");
    if (pausedToday) return showToast("今天处于游戏暂停期。");
    if (activeGame) return showToast("已有游戏计时或停止确认待处理。");
    if (coupon) {
      if (data.coupons.filter((item) => item.usedAt && localDateKey(new Date(item.usedAt)) === today).length >= 1) return showToast("今天已经使用过一张阶段奖励券。");
    } else {
      if (minutes > remainingMinutes) return showToast("今天剩余额度不足。先完成现实产出，再增加可用时间。");
    }
    if (Notification.permission === "default") void Notification.requestPermission();
    const startedAt = new Date();
    const endsAt = new Date(startedAt.getTime() + minutes * 60_000);
    const id = newId();
    await db.transaction("rw", db.gameSessions, db.pointLedger, db.rewardCoupons, db.dailyMainTasks, db.constructionRecords, async () => {
      await db.gameSessions.add({
        legacyId: id, dateKey: today, createdAt: startedAt, source: coupon ? "coupon" : "points",
        sourceId: coupon?.legacyId ?? null, minutes, pointsSpentHalf: 0,
        startedAt, endsAt, stopConfirmDueAt: new Date(endsAt.getTime() + 10 * 60_000), stoppedAt: null, status: "running",
      });
      if (coupon) await db.rewardCoupons.update(coupon.id!, { usedAt: startedAt });
      if (mainTask) await db.dailyMainTasks.update(mainTask.id!, { lockedAt: mainTask.lockedAt ?? startedAt });
      await db.constructionRecords.where("dateKey").equals(today).modify({ lockedAt: startedAt });
    });
    showToast(`游戏计时已开始：${minutes}分钟，到点停止。`);
  };

  const stopGame = async (session: GameSession, stopped: boolean) => {
    await db.gameSessions.update(session.id!, {
      status: stopped ? "stopped" : "lost_control",
      stoppedAt: stopped ? new Date() : null,
    });
    document.title = "日常管理";
    showToast(stopped ? "已确认按时停止。" : "已记录游戏失控：今天禁兑，明天暂停一天。");
  };

  const confirmNoGiveUp = async () => {
    if (new Date(now).getHours() < 20) return showToast("每天20:00后才能进行不躺平确认。");
    if (rumination.some((record) => record.kind === "violation" && record.triggers.includes("avoidance") && localDateKey(new Date(record.createdAt)) === today)) return showToast("今天已有自暴自弃不行动记录，不能确认。");
    const qualifiedDay = !!mainTask?.completedAt && !unresolved &&
      !(avoidance?.debts.some((debt) => !["completed", "invalid"].includes(debt.status)) ?? false) &&
      (data?.construction.some((record) => record.dateKey === today && record.status === "completed") ?? false) &&
      !(data?.games.some((game) => game.dateKey === today && runtimeGameStatus(game, new Date(now)) === "lost_control") ?? false);
    const existing = data?.reviews.find((review) => review.dateKey === today);
    if (existing) await db.dailyReviews.update(existing.id!, { noGiveUpConfirmed: true, qualifiedDay });
    else await db.dailyReviews.add({ legacyId: newId(), dateKey: today, createdAt: new Date(), noGiveUpConfirmed: true, qualifiedDay, nightBoundaryForDate: null, nightBoundaryConfirmed: false, mealForDate: null, mealConfirmed: false });
    await issueStreakCoupons(today, qualifiedDay);
    showToast(qualifiedDay ? "今日执行已确认，并计入连续周期。" : "已确认不躺平；今日尚未满足3天合格日条件。");
  };

  const issueStreakCoupons = async (dateKey: string, qualifiedToday: boolean) => {
    if (!data) return;
    const reviews = [...data.reviews.filter((review) => review.dateKey !== dateKey), {
      dateKey, qualifiedDay: qualifiedToday, noGiveUpConfirmed: true,
    }];
    const countBack = (predicate: (review: { qualifiedDay: boolean; noGiveUpConfirmed: boolean }) => boolean) => {
      let count = 0;
      const cursor = new Date(`${dateKey}T12:00:00`);
      while (true) {
        const key = localDateKey(cursor);
        const review = reviews.find((item) => item.dateKey === key);
        if (!review || !predicate(review)) return count;
        count++; cursor.setDate(cursor.getDate() - 1);
      }
    };
    const qualifiedStreak = countBack((review) => review.qualifiedDay);
    const noGiveUpStreak = countBack((review) => review.noGiveUpConfirmed);
    if (qualifiedStreak > 0 && qualifiedStreak % 3 === 0 && !data.coupons.some((coupon) => coupon.type === "three_day_30" && coupon.sourcePeriod === dateKey)) {
      const expires = new Date(); expires.setDate(expires.getDate() + 7);
      await db.rewardCoupons.add({ legacyId: newId(), createdAt: new Date(), type: "three_day_30", validFrom: new Date(), expiresAt: expires, usedAt: null, sourcePeriod: dateKey });
    }
    if (noGiveUpStreak > 0 && noGiveUpStreak % 7 === 0 && !data.coupons.some((coupon) => coupon.type === "seven_day_60" && coupon.sourcePeriod === dateKey)) {
      const validFrom = new Date();
      while (validFrom.getDay() !== 6) validFrom.setDate(validFrom.getDate() + 1);
      validFrom.setHours(0, 0, 0, 0);
      const expiresAt = new Date(validFrom); expiresAt.setDate(expiresAt.getDate() + 2);
      await db.rewardCoupons.add({ legacyId: newId(), createdAt: new Date(), type: "seven_day_60", validFrom, expiresAt, usedAt: null, sourcePeriod: dateKey });
    }
  };

  const completeMilestone = async (threshold: 10 | 20) => {
    const milestone = data?.milestones.find((item) => item.threshold === threshold);
    if (!milestone || !milestoneText.trim()) return showToast("请填写实际完成结果。");
    if (threshold === 20 && !milestoneBudget.trim()) return showToast("请先填写预算上限。");
    await db.rewardMilestones.update(milestone.id!, {
      outcome: milestoneText, budget: threshold === 20 ? milestoneBudget : "", completedAt: new Date(),
    });
    setMilestoneText(""); setMilestoneBudget(""); showToast("现实里程碑已完成。");
  };

  if (!data) return <Card><p>正在读取建设积分……</p></Card>;

  if (activeGame) {
    const status = runtimeGameStatus(activeGame, new Date(now));
    const remaining = Math.max(0, Math.ceil((new Date(activeGame.endsAt).getTime() - now) / 1000));
    return <Card className="rumination-active">
      <p className="workspace-eyebrow">GAME TIMER</p>
      <h2>{status === "running" ? "游戏时间进行中" : status === "lost_control" ? "停止确认已超时" : "游戏时间结束"}</h2>
      <div className="rumination-clock" aria-live="assertive">{status === "running" ? clock(remaining) : "00:00"}</div>
      <p>{status === "running" ? "计时不可暂停。到点停止，不采用“再赢一局”。" : "请立即停止游戏并如实确认。"}</p>
      {status !== "running" && <div className="rumination-actions">
        <Button accent="purple" onClick={() => stopGame(activeGame, true)}>我已经停止</Button>
        {status !== "lost_control" && <Button variant="secondary" onClick={() => stopGame(activeGame, false)}>我没有停下</Button>}
      </div>}
    </Card>;
  }

  return <div className="rumination-reward">
    <section className="rumination-stats">
      <div><span>今日总额度</span><strong>{dailyAllowance}<small>/120 分钟</small></strong></div>
      <div><span>当前可用</span><strong>{remainingMinutes}<small> 分钟</small></strong></div>
      <div><span>基础娱乐</span><strong>30<small> 分钟</small></strong></div>
      <div><span>绩效加时</span><strong>+{bonusMinutes}<small>/90 分钟</small></strong></div>
    </section>
    <div className="rumination-subnav">
      <button className={section === "build" ? "active" : ""} onClick={() => setSection("build")}>现实产出</button>
      <button className={section === "game" ? "active" : ""} onClick={() => setSection("game")}>使用额度</button>
      <button className={section === "progress" ? "active" : ""} onClick={() => setSection("progress")}>复盘与阶段</button>
    </div>

    {section === "build" && <>
      <Card>
        <CardHeader title="今日最低主线任务" subtitle="先定义完成标准，完成主线后才能兑换游戏。" />
        {mainTask ? <div className="rumination-task">
          <strong>{mainTask.title}</strong><p>{mainTask.completionStandard}</p>
          {mainTask.completedAt ? <p className="rumination-success">已完成：{mainTask.output}</p> : <>
            <textarea className="rumination-input" value={taskOutput} onChange={(event) => setTaskOutput(event.target.value)} placeholder="实际产出或完成证据" />
            <Button accent="purple" onClick={completeMainTask}>确认主线完成</Button>
          </>}
        </div> : <div className="rumination-form-grid">
          <input className="rumination-input" value={taskTitle} onChange={(event) => setTaskTitle(event.target.value)} placeholder="今天最低要完成什么？" />
          <input className="rumination-input" value={taskStandard} onChange={(event) => setTaskStandard(event.target.value)} placeholder="怎样算完成？要具体、可验证" />
          <Button accent="purple" onClick={saveMainTask}>定义今日主线</Button>
        </div>}
      </Card>
      <Card>
        <CardHeader title="登记一次现实建设" subtitle="支持当天事后登记；同一时间段不能重复计分。" />
        <div className="rumination-form-grid">
          <select className="rumination-input" value={buildType} onChange={(event) => setBuildType(event.target.value as typeof buildType)}>
            <option value="focus">30分钟主线番茄钟</option><option value="gym">健身训练 +20分钟</option><option value="cardio">无氧后有氧 +20分钟</option><option value="social">主动社交行动 +20分钟</option>
          </select>
          {buildType !== "social" && <label>开始时间 <input className="rumination-input" type="time" value={buildStart} onChange={(event) => setBuildStart(event.target.value)} /></label>}
          <label>建设时长（分钟）<input className="rumination-input" type="number" min="1" step="1" value={buildDuration} onChange={(event) => setBuildDuration(event.target.value)} /></label>
          <textarea className="rumination-input" value={buildOutput} onChange={(event) => setBuildOutput(event.target.value)} placeholder="完成了什么？代码、题目、训练内容或距离" />
          <label className="rumination-check"><input type="checkbox" checked={integrity} onChange={() => setIntegrity(!integrity)} />{buildType === "social" ? "我确认已经发出邀请、联系或完成一次真实交流" : `我确认真实完成 ${buildDuration || 0} 分钟，没有刷手机或混时间`}</label>
          <Button accent="purple" onClick={registerBuild}>完成登记</Button>
          <Button variant="secondary" onClick={addMealPending}>登记正常减脂餐（明早确认）</Button>
        </div>
      </Card>
      {(data.construction.some((record) => record.dateKey === today)) && <Card>
        <CardHeader title="今日建设记录" subtitle="手动记录在相关积分兑换前可以撤销。" />
        <div className="rumination-coupon-list">
          {data.construction.filter((record) => record.dateKey === today && record.status !== "reversed").map((record) => <div className="rumination-record-row" key={record.legacyId}>
            <span><strong>{CONSTRUCTION_LABELS[record.type]}</strong><small>{record.output} · {record.endedAt ? `${Math.round((new Date(record.endedAt).getTime() - new Date(record.occurredAt).getTime()) / 60_000)} 分钟` : record.type === "social" ? "+20分钟游戏额度" : record.pointsHalf ? `+${halfToPoints(record.pointsHalf)}分` : record.pointsReason}</small></span>
            {record.source === "manual" && !record.lockedAt && <button onClick={() => reverseConstruction(record.legacyId)}>撤销</button>}
          </div>)}
        </div>
      </Card>}
      {new Date(now).getHours() < 12 && <Card>
        <CardHeader title="上午延迟结算" subtitle="只结算已经守住的行为，不提前发分。" />
        <div className="rumination-actions">
          <Button variant="secondary" onClick={() => settlePrevious("meal")}>确认昨日餐后没有补吃 +0.5</Button>
          <Button variant="secondary" onClick={() => settlePrevious("night")}>确认昨晚守住边界 +1</Button>
        </div>
      </Card>}
    </>}

    {section === "game" && <>
      <Card>
        <CardHeader title="今天的游戏额度" subtitle="基础 30 分钟永远保留；现实产出最多再增加 90 分钟。" />
        <div className="reward-breakdown">
          <div className="done"><span>基础娱乐额度</span><strong>+30 分钟</strong></div>
          <div className={mainTaskBonus ? "done" : ""}><span>完成主要任务闭环</span><strong>+30 分钟</strong></div>
          <div className={trainingBonus ? "done" : ""}><span>完成健身训练</span><strong>+20 分钟</strong></div>
          <div className={socialBonus ? "done" : ""}><span>完成主动社交行动</span><strong>+20 分钟</strong></div>
          <div className={reviewBonus ? "done" : ""}><span>完成复盘记录</span><strong>+10 分钟</strong></div>
          <div className={cutBonus ? "done" : ""}><span>成功拦截反刍并转行动</span><strong>+10 分钟</strong></div>
        </div>
      </Card>
      <Card>
      <CardHeader title="开始游戏" subtitle="只能使用已经获得的额度；点击后立即计时，不能先玩后补任务。" />
      {pausedToday && <p className="rumination-warning">因昨天游戏失控，今天暂停兑换。</p>}
      {unresolved && <p className="rumination-warning">还有处罚或补偿任务未完成，暂不能兑换。</p>}
      <div className="rumination-actions">
        {[10, 20, 30, 60].map((minutes) => <Button key={minutes} accent="purple" disabled={remainingMinutes < minutes} onClick={() => startGame(minutes)}>开始 {minutes} 分钟</Button>)}
      </div>
      {validCoupons.length > 0 && <div className="rumination-coupon-list">{validCoupons.map((coupon) => <button key={coupon.legacyId} onClick={() => startGame(coupon.type === "three_day_30" ? 30 : 60, coupon)}>
        <strong>{coupon.type === "three_day_30" ? "连续3天 · 30分钟券" : "连续7天 · 周末60分钟券"}</strong>
        <span>有效至 {new Date(coupon.expiresAt).toLocaleString()}</span>
      </button>)}</div>}
    </Card></>}

    {section === "progress" && <>
      <Card>
        <CardHeader title="连续执行" subtitle="每天20:00后复盘；阶段奖励独立于普通60分钟额度。" />
        <Button accent="purple" onClick={confirmNoGiveUp}>确认今天没有自暴自弃躺平</Button>
      </Card>
      <Card>
        <CardHeader title="现实里程碑" subtitle={`累计成功中断 ${successfulCuts} 次`} />
        <div className="rumination-milestones">
          {[10, 20].map((threshold) => {
            const milestone = data.milestones.find((item) => item.threshold === threshold);
            return <div key={threshold}><strong>{threshold}次</strong><span>{milestone ? milestone.completedAt ? `已完成：${milestone.outcome}` : milestone.title : "尚未解锁"}</span></div>;
          })}
        </div>
        {data.milestones.some((item) => !item.completedAt) && <div className="rumination-form-grid">
          <textarea className="rumination-input" value={milestoneText} onChange={(event) => setMilestoneText(event.target.value)} placeholder="记录线下活动或购买结果" />
          {data.milestones.some((item) => item.threshold === 20 && !item.completedAt) && <input className="rumination-input" value={milestoneBudget} onChange={(event) => setMilestoneBudget(event.target.value)} placeholder="20次里程碑预算上限" />}
          <div className="rumination-actions">
            {data.milestones.filter((item) => !item.completedAt).map((item) => <Button key={item.threshold} variant="secondary" onClick={() => completeMilestone(item.threshold)}>完成{item.threshold}次里程碑</Button>)}
          </div>
        </div>}
      </Card>
    </>}
  </div>;
}
