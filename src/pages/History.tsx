import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import {
  useCbtRecords,
  useGameToStudyRecords,
  useHardStartRecords,
  useRecoveryRecords,
  useRuminationRecords,
  useExecutionAvoidance,
  useRuminationRewards,
} from "../hooks/useDB";
import { AppIcon, type AppIconName } from "../components/ui/AppIcon";
import { CbtAiWorkspace } from "../components/cbt/CbtAiWorkspace";
import { DISTORTION_LABELS, PROBLEM_TYPE_LABELS, RESISTANCE_LABELS } from "../lib/constants";
import { CONSTRUCTION_LABELS, halfToPoints } from "../lib/rumination-rewards";
import { exportAllData } from "../lib/export-data";
import { useUIStore } from "../stores/uiStore";
import type {
  ConstructionRecord,
  CbtRecord,
  DailyMainTask,
  DailyReview,
  FocusRecoveryRecord,
  GameSession,
  GameToStudyRecord,
  HardStartRecord,
  PointLedgerEntry,
  RewardCoupon,
  RewardMilestone,
  RuminationRecord,
  AvoidanceEvent,
} from "../types";

type HistoryType = "all" | "cbt" | "game" | "hard" | "recovery" | "rumination" | "reward" | "avoidance";

type RewardHistoryData =
  | { kind: "mainTask"; value: DailyMainTask }
  | { kind: "construction"; value: ConstructionRecord }
  | { kind: "ledger"; value: PointLedgerEntry }
  | { kind: "gameSession"; value: GameSession }
  | { kind: "coupon"; value: RewardCoupon }
  | { kind: "review"; value: DailyReview }
  | { kind: "milestone"; value: RewardMilestone };

type HistoryItem =
  | { key: string; type: "cbt"; date: Date; title: string; summary: string; data: CbtRecord }
  | { key: string; type: "game"; date: Date; title: string; summary: string; data: GameToStudyRecord }
  | { key: string; type: "hard"; date: Date; title: string; summary: string; data: HardStartRecord }
  | { key: string; type: "recovery"; date: Date; title: string; summary: string; data: FocusRecoveryRecord }
  | { key: string; type: "rumination"; date: Date; title: string; summary: string; data: RuminationRecord }
  | { key: string; type: "reward"; date: Date; title: string; summary: string; data: RewardHistoryData }
  | { key: string; type: "avoidance"; date: Date; title: string; summary: string; data: AvoidanceEvent };

const typeMeta: Record<Exclude<HistoryType, "all">, { label: string; icon: AppIconName; color: string; soft: string }> = {
  cbt: { label: "CBT 治疗", icon: "leaf", color: "#3370ff", soft: "#eaf0ff" },
  game: { label: "游戏切换", icon: "switch", color: "#00a870", soft: "#e6f7f1" },
  hard: { label: "难事启动", icon: "blocks", color: "#7b67d1", soft: "#f0edff" },
  recovery: { label: "专注恢复", icon: "focus", color: "#d46b08", soft: "#fff2e2" },
  rumination: { label: "反刍拦截", icon: "spark", color: "#7b67d1", soft: "#f0edff" },
  reward: { label: "游戏奖励", icon: "switch", color: "#16805a", soft: "#e8f6f0" },
  avoidance: { label: "执行防逃避", icon: "focus", color: "#b05b2e", soft: "#fff1e9" },
};

const filters: { key: HistoryType; label: string }[] = [
  { key: "all", label: "全部" },
  { key: "cbt", label: "CBT" },
  { key: "game", label: "游戏切换" },
  { key: "hard", label: "难事启动" },
  { key: "recovery", label: "专注恢复" },
  { key: "rumination", label: "反刍拦截" },
  { key: "reward", label: "游戏奖励" },
  { key: "avoidance", label: "执行防逃避" },
];

function recordDate(value: Date) {
  return value instanceof Date ? value : new Date(value);
}

function dateTime(value: Date) {
  return new Intl.DateTimeFormat("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(recordDate(value));
}

function fullDateTime(value?: Date | null) {
  return value ? dateTime(recordDate(value)) : "";
}

function yesNo(value: boolean) {
  return value ? "是" : "否";
}

function DetailRow({ label, value }: { label: string; value?: string | number | null }) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="history-detail-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="history-section">
      <h3>{title}</h3>
      <dl>{children}</dl>
    </section>
  );
}

function RecordDetail({ item }: { item: HistoryItem }) {
  if (item.type === "cbt") {
    const r = item.data;
    return (
      <>
        <Section title="事件与自动想法">
          <DetailRow label="发生了什么" value={r.event} />
          <DetailRow label="自动想法" value={r.autoThought} />
          <DetailRow label="后续行为" value={r.behavior} />
        </Section>
        <Section title="事实检查">
          <DetailRow label="事实" value={r.fact} />
          <DetailRow label="我的解读" value={r.interpretation} />
          <DetailRow label="我的预测" value={r.prediction} />
          <DetailRow label="支持证据" value={r.evidenceFor} />
          <DetailRow label="反对证据" value={r.evidenceAgainst} />
          <DetailRow
            label="思维模式"
            value={r.distortions?.map((key) => DISTORTION_LABELS[key]).join("、")}
          />
        </Section>
        <Section title="新的行动">
          <DetailRow label="平衡想法" value={r.accurate || r.newThought} />
          <DetailRow label="问题类型" value={PROBLEM_TYPE_LABELS[r.problemType]} />
          <DetailRow label="最小一步" value={r.actionMini} />
          <DetailRow label="今天行动" value={r.actionToday} />
          <DetailRow label="行动计划" value={r.solvablePlan || r.actionWhat} />
        </Section>
        <Section title="情绪变化">
          <DetailRow label="焦虑" value={`${r.anxietyBefore} → ${r.anxietyAfter}`} />
          <DetailRow label="悲伤" value={`${r.sadnessBefore} → ${r.sadnessAfter}`} />
          <DetailRow label="羞耻" value={`${r.shameBefore} → ${r.shameAfter}`} />
          <DetailRow label="愤怒" value={`${r.angerBefore} → ${r.angerAfter}`} />
        </Section>
      </>
    );
  }

  if (item.type === "game") {
    const r = item.data;
    return (
      <>
        <Section title="状态切换">
          <DetailRow label="刚刚发生了什么" value={r.whatHappened} />
          <DetailRow label="身体切换" value={r.selectedTasks.join("、")} />
        </Section>
        <Section title="重新掌控">
          <DetailRow label="今天还剩什么" value={r.whatRemaining} />
          <DetailRow label="最小胜利" value={r.minVictory} />
          <DetailRow label="低难度任务" value={r.lowDiffTask} />
          <DetailRow label="主要任务" value={r.mainTask} />
        </Section>
      </>
    );
  }

  if (item.type === "hard") {
    const r = item.data;
    return (
      <>
        <Section title="要启动的事">
          <DetailRow label="主题" value={r.topic} />
          <DetailRow label="用途" value={r.purpose} />
          <DetailRow
            label="具体阻力"
            value={r.resistance ? RESISTANCE_LABELS[r.resistance].title : ""}
          />
        </Section>
        <Section title="实验结果">
          <DetailRow label="20 分钟实验" value={r.experiment} />
          <DetailRow label="第一动作" value={r.firstAction} />
          <DetailRow label="实际投入" value={`${r.actualMin} 分钟`} />
          <DetailRow label="完成了什么" value={r.done} />
          <DetailRow label="卡点" value={r.blocker} />
          <DetailRow label="下一步" value={r.nextStep} />
        </Section>
      </>
    );
  }

  if (item.type === "avoidance") {
    const r = item.data;
    const labels = {
      tool_optimization: "优化工具超时",
      repeated_research: "重复研究方法",
      new_project: "已经开新坑",
    };
    return <>
      <Section title="执行防逃避">
        <DetailRow label="违规类型" value={labels[r.primaryType]} />
        <DetailRow label="当时行为" value={r.activity} />
        <DetailRow label="本应推进" value={r.intendedTask} />
        <DetailRow label="估算时长" value={r.estimatedMinutes ? `${r.estimatedMinutes}分钟` : ""} />
        <DetailRow label="关闭或停车" value={r.parkedOrClosed} />
        <DetailRow label="记录状态" value={r.status === "valid" ? "有效" : `误报：${r.correctionReason}`} />
      </Section>
    </>;
  }

  if (item.type === "rumination") {
    const r = item.data;
    const labels = { relationship: "过去关系", self_attack: "攻击自己", avoidance: "逃避不行动", old_records: "主动翻旧记录" };
    return <>
      <Section title={r.kind === "cut" ? "及时切断" : "违规与现实建设税"}>
        <DetailRow label="记录类型" value={r.kind === "cut" ? "及时切断（不计违规）" : "持续超过 3 分钟"} />
        <DetailRow label="触发类型" value={r.triggers.map((key) => labels[key]).join("、")} />
        <DetailRow label="具体发生" value={r.summary} />
        <DetailRow label="持续时间" value={r.durationMinutes ? `${r.durationMinutes} 分钟` : "及时切断"} />
      </Section>
      {r.kind === "violation" && <Section title="执行结果">
        <DetailRow label="系统推荐" value={r.recommendedPenalty} />
        <DetailRow label="实际执行" value={r.actualPenalty} />
        <DetailRow label="改选原因" value={r.changeReason} />
        <DetailRow label="完成状态" value={r.status} />
        <DetailRow label="实际产出" value={r.output} />
      </Section>}
    </>;
  }

  if (item.type === "reward") {
    const reward = item.data;
    if (reward.kind === "mainTask") {
      const r = reward.value;
      return <Section title="今日最低主线">
        <DetailRow label="日期" value={r.dateKey} />
        <DetailRow label="任务" value={r.title} />
        <DetailRow label="完成标准" value={r.completionStandard} />
        <DetailRow label="完成时间" value={fullDateTime(r.completedAt)} />
        <DetailRow label="实际产出" value={r.output} />
        <DetailRow label="锁定时间" value={fullDateTime(r.lockedAt)} />
        <DetailRow label="修改次数" value={r.changeLog?.length ?? 0} />
      </Section>;
    }
    if (reward.kind === "construction") {
      const r = reward.value;
      const status = { completed: "已完成", pending_confirmation: "待确认", reversed: "已撤销" };
      const source = { manual: "主动记录", penalty: "处罚完成", delayed: "延迟确认" };
      return <Section title="现实建设记录">
        <DetailRow label="日期" value={r.dateKey} />
        <DetailRow label="建设类型" value={CONSTRUCTION_LABELS[r.type]} />
        <DetailRow label="记录来源" value={source[r.source]} />
        <DetailRow label="状态" value={status[r.status]} />
        <DetailRow label="实际产出" value={r.output} />
        <DetailRow label="建设时长" value={r.endedAt ? `${Math.round((new Date(r.endedAt).getTime() - new Date(r.occurredAt).getTime()) / 60_000)} 分钟` : "未填写"} />
        <DetailRow label="获得积分" value={`${halfToPoints(r.pointsHalf)} 分`} />
        <DetailRow label="积分说明" value={r.pointsReason} />
        <DetailRow label="诚信确认" value={yesNo(r.integrityConfirmed)} />
        <DetailRow label="结束时间" value={fullDateTime(r.endedAt)} />
      </Section>;
    }
    if (reward.kind === "ledger") {
      const r = reward.value;
      const kind = { earn: "获得", spend: "消费", reverse: "冲正" };
      const amount = `${r.amountHalf > 0 ? "+" : ""}${halfToPoints(r.amountHalf)} 分`;
      return <Section title="积分账本">
        <DetailRow label="日期" value={r.dateKey} />
        <DetailRow label="账目类型" value={kind[r.kind]} />
        <DetailRow label="积分变动" value={amount} />
        <DetailRow label="来源" value={r.sourceType === "game" ? "游戏兑换" : CONSTRUCTION_LABELS[r.sourceType]} />
        <DetailRow label="说明" value={r.note} />
      </Section>;
    }
    if (reward.kind === "gameSession") {
      const r = reward.value;
      const source = { points: "普通积分兑换", coupon: "阶段奖励券" };
      const status = { running: "进行中", awaiting_stop: "等待停止确认", stopped: "已按时停止", lost_control: "超时失控" };
      return <Section title="游戏会话">
        <DetailRow label="日期" value={r.dateKey} />
        <DetailRow label="开启方式" value={source[r.source]} />
        <DetailRow label="游戏时长" value={`${r.minutes} 分钟`} />
        <DetailRow label="消费积分" value={`${halfToPoints(r.pointsSpentHalf)} 分`} />
        <DetailRow label="开始时间" value={fullDateTime(r.startedAt)} />
        <DetailRow label="结束时间" value={fullDateTime(r.endsAt)} />
        <DetailRow label="停止时间" value={fullDateTime(r.stoppedAt)} />
        <DetailRow label="最终状态" value={status[r.status]} />
      </Section>;
    }
    if (reward.kind === "coupon") {
      const r = reward.value;
      return <Section title="阶段奖励券">
        <DetailRow label="奖励类型" value={r.type === "three_day_30" ? "连续 3 天 · 30 分钟" : "连续 7 天 · 60 分钟"} />
        <DetailRow label="来源周期" value={r.sourcePeriod} />
        <DetailRow label="生效时间" value={fullDateTime(r.validFrom)} />
        <DetailRow label="过期时间" value={fullDateTime(r.expiresAt)} />
        <DetailRow label="使用状态" value={r.usedAt ? "已使用" : new Date(r.expiresAt) < new Date() ? "已过期" : "可使用"} />
        <DetailRow label="使用时间" value={fullDateTime(r.usedAt)} />
      </Section>;
    }
    if (reward.kind === "review") {
      const r = reward.value;
      return <Section title="每日资格复盘">
        <DetailRow label="日期" value={r.dateKey} />
        <DetailRow label="没有自暴自弃" value={yesNo(r.noGiveUpConfirmed)} />
        <DetailRow label="合格执行日" value={yesNo(r.qualifiedDay)} />
        <DetailRow label="守住夜间边界" value={yesNo(r.nightBoundaryConfirmed)} />
        <DetailRow label="减脂餐确认" value={yesNo(r.mealConfirmed)} />
      </Section>;
    }
    const r = reward.value;
    return <Section title="现实里程碑">
      <DetailRow label="积分门槛" value={`${r.threshold} 分`} />
      <DetailRow label="奖励内容" value={r.title} />
      <DetailRow label="预算" value={r.budget} />
      <DetailRow label="解锁时间" value={fullDateTime(r.unlockedAt)} />
      <DetailRow label="完成时间" value={fullDateTime(r.completedAt)} />
      <DetailRow label="实际结果" value={r.outcome} />
    </Section>;
  }

  const r = item.data;
  const verdict = { go: "可以继续", rest: "继续休息", stop: "停止高强度任务" };
  return (
    <>
      <Section title="保存的断点">
        <DetailRow label="停在哪里" value={r.whereWasI} />
        <DetailRow label="回来第一步" value={r.nextStep} />
        <DetailRow label="当前卡点" value={r.blocker} />
      </Section>
      <Section title="恢复过程">
        <DetailRow label="身体活动" value={r.bodyActivity} />
        <DetailRow label="活动时长" value={`${r.bodyDuration} 分钟`} />
        <DetailRow label="静态降温" value={`${r.coolDuration} 分钟`} />
        <DetailRow label="恢复判断" value={r.verdict ? verdict[r.verdict] : ""} />
      </Section>
    </>
  );
}

export default function History() {
  const cbt = useCbtRecords();
  const game = useGameToStudyRecords();
  const hard = useHardStartRecords();
  const recovery = useRecoveryRecords();
  const rumination = useRuminationRecords();
  const rewards = useRuminationRewards();
  const avoidance = useExecutionAvoidance();
  const showToast = useUIStore((state) => state.showToast);
  const [exporting, setExporting] = useState(false);
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedType = searchParams.get("type") as HistoryType | null;
  const activeType = filters.some((item) => item.key === requestedType) ? requestedType! : "all";
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const items = useMemo<HistoryItem[]>(() => {
    const all: HistoryItem[] = [
      ...(cbt ?? []).map((data) => ({
        key: `cbt-${data.id ?? data.legacyId}`,
        type: "cbt" as const,
        date: recordDate(data.createdAt),
        title: data.event || data.targetThought || "未命名 CBT 记录",
        summary: data.newThought || data.accurate || data.autoThought || "已完成一次 CBT 梳理",
        data,
      })),
      ...(game ?? []).map((data) => ({
        key: `game-${data.id ?? data.legacyId}`,
        type: "game" as const,
        date: recordDate(data.createdAt),
        title: data.mainTask || data.lowDiffTask || "游戏后切换",
        summary: data.minVictory || data.whatRemaining || "已完成一次状态切换",
        data,
      })),
      ...(hard ?? []).map((data) => ({
        key: `hard-${data.id ?? data.legacyId}`,
        type: "hard" as const,
        date: recordDate(data.createdAt),
        title: data.topic || "未命名难事",
        summary: data.nextStep || data.firstAction || data.experiment || "已完成一次启动实验",
        data,
      })),
      ...(recovery ?? []).map((data) => ({
        key: `recovery-${data.id ?? data.legacyId}`,
        type: "recovery" as const,
        date: recordDate(data.createdAt),
        title: data.whereWasI || "专注恢复",
        summary: data.nextStep || data.blocker || "已完成一次专注恢复",
        data,
      })),
      ...(rumination ?? []).map((data) => ({
        key: `rumination-${data.id ?? data.legacyId}`,
        type: "rumination" as const,
        date: recordDate(data.createdAt),
        title: data.kind === "cut" ? "及时切断" : "现实建设税",
        summary: data.output || data.summary || "反刍拦截记录",
        data,
      })),
      ...((rewards?.mainTasks ?? []).map((value) => ({
        key: `reward-main-${value.id ?? value.legacyId}`,
        type: "reward" as const,
        date: recordDate(value.createdAt),
        title: value.title || "今日最低主线",
        summary: value.completedAt ? `已完成 · ${value.output || value.completionStandard}` : "已创建，等待完成",
        data: { kind: "mainTask" as const, value },
      }))),
      ...((rewards?.construction ?? []).map((value) => ({
        key: `reward-construction-${value.id ?? value.legacyId}`,
        type: "reward" as const,
        date: recordDate(value.createdAt),
        title: CONSTRUCTION_LABELS[value.type],
        summary: `${value.status === "completed" ? "已完成" : value.status === "reversed" ? "已撤销" : "待确认"} · ${halfToPoints(value.pointsHalf)} 分`,
        data: { kind: "construction" as const, value },
      }))),
      ...((rewards?.ledger ?? []).map((value) => ({
        key: `reward-ledger-${value.id ?? value.legacyId}`,
        type: "reward" as const,
        date: recordDate(value.createdAt),
        title: value.kind === "earn" ? "获得现实建设积分" : value.kind === "spend" ? "消费现实建设积分" : "积分冲正",
        summary: `${value.amountHalf > 0 ? "+" : ""}${halfToPoints(value.amountHalf)} 分 · ${value.note}`,
        data: { kind: "ledger" as const, value },
      }))),
      ...((rewards?.games ?? []).map((value) => ({
        key: `reward-game-${value.id ?? value.legacyId}`,
        type: "reward" as const,
        date: recordDate(value.createdAt),
        title: `${value.minutes} 分钟游戏会话`,
        summary: `${value.source === "points" ? "积分兑换" : "奖励券"} · ${value.status === "stopped" ? "已停止" : value.status}`,
        data: { kind: "gameSession" as const, value },
      }))),
      ...((rewards?.coupons ?? []).map((value) => ({
        key: `reward-coupon-${value.id ?? value.legacyId}`,
        type: "reward" as const,
        date: recordDate(value.createdAt),
        title: value.type === "three_day_30" ? "3 天阶段奖励券" : "7 天阶段奖励券",
        summary: value.usedAt ? "已使用" : new Date(value.expiresAt) < new Date() ? "已过期" : "待使用",
        data: { kind: "coupon" as const, value },
      }))),
      ...((rewards?.reviews ?? []).map((value) => ({
        key: `reward-review-${value.id ?? value.legacyId}`,
        type: "reward" as const,
        date: recordDate(value.createdAt),
        title: `${value.dateKey} 每日资格复盘`,
        summary: value.qualifiedDay ? "合格执行日" : "未达到合格条件",
        data: { kind: "review" as const, value },
      }))),
      ...((rewards?.milestones ?? []).map((value) => ({
        key: `reward-milestone-${value.id ?? value.legacyId}`,
        type: "reward" as const,
        date: recordDate(value.unlockedAt),
        title: value.title || `${value.threshold} 分现实里程碑`,
        summary: value.completedAt ? `已完成 · ${value.outcome || "已兑现奖励"}` : `已解锁 · ${value.threshold} 分`,
        data: { kind: "milestone" as const, value },
      }))),
      ...((avoidance?.events ?? []).map((data) => ({
        key: `avoidance-${data.id ?? data.legacyId}`,
        type: "avoidance" as const,
        date: recordDate(data.createdAt),
        title: data.primaryType === "tool_optimization" ? "优化工具超时" : data.primaryType === "repeated_research" ? "重复研究方法" : "已经开新坑",
        summary: data.intendedTask || data.activity || "执行防逃避截停记录",
        data,
      }))),
    ];
    return all
      .filter((item) => activeType === "all" || item.type === activeType)
      .sort((a, b) => b.date.getTime() - a.date.getTime());
  }, [activeType, avoidance, cbt, game, hard, recovery, rewards, rumination]);

  useEffect(() => {
    if (!items.some((item) => item.key === selectedKey)) {
      setSelectedKey(items[0]?.key ?? null);
    }
  }, [items, selectedKey]);

  const selected = items.find((item) => item.key === selectedKey) ?? items[0];

  return (
    <div className="history-page animate-fade-in">
      <div className="workspace-titlebar">
        <div>
          <p className="workspace-eyebrow">记录中心</p>
          <h1>历史记录</h1>
          <p>所有完成过的自我管理流程都保存在这里。</p>
        </div>
        <div className="history-title-actions">
          <div className="history-count">
            <AppIcon name="clock" className="h-4 w-4" />
            {items.length} 条记录
          </div>
          <button
            className="history-export"
            disabled={exporting}
            onClick={async () => {
              setExporting(true);
              try {
                const count = await exportAllData();
                showToast(`已导出 ${count} 条数据`);
              } catch {
                showToast("导出失败，请稍后重试");
              } finally {
                setExporting(false);
              }
            }}
          >
            <AppIcon name="export" className="h-4 w-4" />
            {exporting ? "导出中…" : "一键导出数据"}
          </button>
        </div>
      </div>

      <div className="history-filters" role="tablist" aria-label="记录类型">
        {filters.map((filter) => (
          <button
            key={filter.key}
            role="tab"
            aria-selected={activeType === filter.key}
            className={activeType === filter.key ? "active" : ""}
            onClick={() => {
              if (filter.key === "all") setSearchParams({});
              else setSearchParams({ type: filter.key });
            }}
          >
            {filter.label}
          </button>
        ))}
      </div>

      <div className="history-workspace">
        <aside className="history-list" aria-label="记录列表">
          {items.length === 0 ? (
            <div className="history-empty-list">
              <AppIcon name="inbox" className="h-8 w-8" />
              <strong>还没有记录</strong>
              <span>完成对应流程后，记录会自动出现在这里。</span>
            </div>
          ) : (
            items.map((item) => {
              const meta = typeMeta[item.type];
              return (
                <button
                  key={item.key}
                  className={`history-list-item ${selected?.key === item.key ? "active" : ""}`}
                  onClick={() => setSelectedKey(item.key)}
                >
                  <span className="history-item-icon" style={{ color: meta.color, background: meta.soft }}>
                    <AppIcon name={meta.icon} className="h-4 w-4" />
                  </span>
                  <span className="history-item-copy">
                    <span className="history-item-topline">
                      <strong>{item.title}</strong>
                      <time>{dateTime(item.date).split(" ")[0]}</time>
                    </span>
                    <span className="history-item-summary">{item.summary}</span>
                    <span className="history-item-type">{meta.label} · {dateTime(item.date)}</span>
                  </span>
                </button>
              );
            })
          )}
        </aside>

        <article className="history-detail">
          {selected ? (
            <>
              <header className="history-detail-header">
                <div
                  className="history-detail-icon"
                  style={{ color: typeMeta[selected.type].color, background: typeMeta[selected.type].soft }}
                >
                  <AppIcon name={typeMeta[selected.type].icon} className="h-5 w-5" />
                </div>
                <div>
                  <span>{typeMeta[selected.type].label}</span>
                  <h2>{selected.title}</h2>
                  <time>{dateTime(selected.date)}</time>
                </div>
              </header>
              <div className="history-detail-body">
                <RecordDetail item={selected} />
                {selected.type === "cbt" && <CbtAiWorkspace key={selected.key} record={selected.data} />}
              </div>
            </>
          ) : (
            <div className="history-empty-detail">
              <AppIcon name="history" className="h-10 w-10" />
              <strong>选择一条记录查看详情</strong>
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
