import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useFocusRecoveryStore } from "../stores/toolStores/focusRecoveryStore";
import { useUIStore } from "../stores/uiStore";
import { db } from "../lib/db";
import { Card, CardHeader } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { TextField } from "../components/ui/TextField";
import { CheckItem } from "../components/ui/CheckItem";
import { OptionCard, VerdictCard } from "../components/ui/OptionCard";
import { ChipGroup } from "../components/ui/ChipGroup";
import { DoDont } from "../components/ui/DoDont";
import { FlowDiagram } from "../components/ui/FlowDiagram";
import { Quote } from "../components/ui/Quote";
import { PhaseBar } from "../components/stepper/PhaseBar";
import { RingTimer } from "../components/timer/RingTimer";
import { copyToClipboard, formatDateCN } from "../lib/utils";
import { BODY_ACTIVITIES, RECOVERY_PHASE_LABELS, RECORD_LIMIT } from "../lib/constants";
import type { RecoveryVerdict } from "../types";

const BODY_DURATION_CHIPS = [
  { label: "5 分钟", value: "5" },
  { label: "8 分钟", value: "8" },
  { label: "10 分钟", value: "10" },
];

const COOL_DURATION_CHIPS = [
  { label: "3 分钟", value: "3" },
  { label: "4 分钟", value: "4" },
  { label: "5 分钟", value: "5" },
];

const CUT_CHECKS = [
  { key: "stand", label: "站起来，离开椅子" },
  { key: "water", label: "喝一杯水" },
  { key: "toilet", label: "上厕所" },
  { key: "lookfar", label: "看远处至少 30 秒" },
  { key: "nophone", label: "不看手机" },
];

function stepToDot(step: number | string): number {
  if (typeof step === "number") {
    const map: Record<number, number> = { 0: -1, 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5 };
    return map[step] ?? -1;
  }
  const map: Record<string, number> = { "3b": 2, "4b": 3 };
  return map[step] ?? -1;
}

export default function FocusRecovery() {
  const store = useFocusRecoveryStore();
  const setTool = useUIStore((s) => s.setTool);
  const showToast = useUIStore((s) => s.showToast);

  useEffect(() => {
    setTool("focus-recovery", "amber");
  }, [setTool]);

  const { currentStep, setCurrentStep, goNext, goPrev, setField, toggleCheck, reset } = store;

  const handleSave = async () => {
    const legacyId = `rec_${Date.now()}`;
    await db.recoveryRecords.add({
      legacyId,
      createdAt: new Date(),
      whereWasI: store.whereWasI,
      nextStep: store.nextStep,
      blocker: store.blocker,
      cutChecks: store.cutChecks,
      bodyActivity: store.bodyActivity,
      bodyDuration: store.bodyDuration,
      coolDuration: store.coolDuration,
      verdict: store.verdict,
    });
    // Enforce record limit
    const count = await db.recoveryRecords.count();
    if (count > RECORD_LIMIT) {
      const oldest = await db.recoveryRecords.orderBy("createdAt").first();
      if (oldest?.id) await db.recoveryRecords.delete(oldest.id);
    }
    await db.activityLog.add({ tool: "focus-recovery", event: "complete", createdAt: new Date() });
    showToast("恢复记录已保存，可在历史记录中查看");
    setCurrentStep(6);
  };

  const handleCopyForAI = async () => {
    const r = store;
    const text = `【专注力恢复记录】\n日期：${formatDateCN(new Date())}\n\n断点位置：${r.whereWasI}\n下一步：${r.nextStep}\n卡点：${r.blocker}\n离开屏幕：${r.cutChecks.join("、") || "无"}\n身体活动：${r.bodyActivity || "未选择"}（${r.bodyDuration} 分钟）\n降温时长：${r.coolDuration} 分钟\n恢复判断：${r.verdict || "未判断"}`;
    const ok = await copyToClipboard(text);
    showToast(ok ? "已复制到剪贴板" : "复制失败");
  };

  const handleReset = () => {
    reset();
    setCurrentStep(0);
  };

  // Step 0: Landing
  if (currentStep === 0) {
    return (
      <div>
        <Card>
          <CardHeader
            title="专注力恢复 · 15 分钟"
            subtitle="高强度专注后的认知负荷释放流程。5 个步骤，一步步来。"
          />
          <FlowDiagram
            steps={[
              { label: "断点", text: "写下做到哪" },
              { label: "离开", text: "离开屏幕" },
              { label: "身体", text: "身体接管" },
              { label: "降温", text: "静态降温" },
              { label: "检查", text: "恢复程度" },
            ]}
          />
          <div className="flex gap-3">
            <Button accent="amber" onClick={() => setCurrentStep(1)}>
              开始恢复流程
            </Button>
            <Link to="/" className="action-link">
              ← 返回首页
            </Link>
          </div>
        </Card>

        {/* Minimal version card */}
        <Card>
          <h3 className="text-sm font-semibold text-text mb-3">⚡ 最简版本</h3>
          <div className="text-sm text-muted space-y-1.5">
            <p>1. 记下做到了哪里（30 秒）</p>
            <p>2. 离开屏幕 2 分钟，不看手机</p>
            <p>3. 做 5 分钟身体活动（散步/拉伸/俯卧撑）</p>
            <p>4. 闭眼或看窗外 3 分钟</p>
            <p>5. 自评恢复程度，决定是否继续</p>
          </div>
        </Card>

        <Quote>高强度专注后的认知疲劳是真实存在的。这个流程不是浪费时间 —— 它是在保护你接下来的几个小时不被低效工作浪费掉。</Quote>
      </div>
    );
  }

  // Step 1: Write breakpoint
  if (currentStep === 1) {
    return (
      <div>
        <PhaseBar phases={RECOVERY_PHASE_LABELS} current={stepToDot(currentStep)} accent="amber" />
        <Card>
          <CardHeader stepTag="STEP 1" title="写下断点 · 1 分钟" subtitle="让大脑可以安全地放下当前任务。" />
          <TextField
            label="刚做到了哪里？"
            hint="具体描述当前的进度和状态"
            value={store.whereWasI}
            onChange={(e) => setField("whereWasI", e.target.value)}
          />
          <TextField
            label="下一步是什么？"
            hint="回来以后从哪开始"
            value={store.nextStep}
            onChange={(e) => setField("nextStep", e.target.value)}
          />
          <TextField
            label="当前卡点？"
            hint="是什么让你觉得需要休息"
            value={store.blocker}
            onChange={(e) => setField("blocker", e.target.value)}
          />
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => goPrev()}>
              ← 返回
            </Button>
            <Button accent="amber" onClick={() => goNext()}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 2: Leave screen
  if (currentStep === 2) {
    return (
      <div>
        <PhaseBar phases={RECOVERY_PHASE_LABELS} current={stepToDot(currentStep)} accent="amber" />
        <Card>
          <CardHeader stepTag="STEP 2" title="立刻离开屏幕 · 2 分钟" subtitle="物理上离开。屏幕是认知负荷的最大来源。" />
          <div className="space-y-2 mb-4">
            {CUT_CHECKS.map((c) => (
              <CheckItem
                key={c.key}
                label={c.label}
                checked={store.cutChecks.includes(c.key)}
                onClick={() => toggleCheck(c.key)}
              />
            ))}
          </div>
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => goPrev()}>
              ← 返回
            </Button>
            <Button accent="amber" onClick={() => goNext()}>
              我做到了 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 3: Body activity
  if (currentStep === 3) {
    return (
      <div>
        <PhaseBar phases={RECOVERY_PHASE_LABELS} current={stepToDot(currentStep)} accent="amber" />
        <Card>
          <CardHeader stepTag="STEP 3" title="身体接管注意力 · 5-10 分钟" subtitle="让身体动起来，大脑会自动切换模式。" />
          <div className="space-y-2 mb-4">
            {BODY_ACTIVITIES.map((act) => (
              <OptionCard
                key={act.key}
                title={act.title}
                description={act.desc}
                hint={act.hint}
                selected={store.bodyActivity === act.key}
                onClick={() => setField("bodyActivity", act.key)}
              />
            ))}
          </div>
          <div className="mb-4">
            <p className="text-xs text-muted mb-2">时长</p>
            <ChipGroup
              chips={BODY_DURATION_CHIPS}
              selected={String(store.bodyDuration)}
              onSelect={(v) => setField("bodyDuration", Number(v))}
            />
          </div>
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => goPrev()}>
              ← 返回
            </Button>
            <Button accent="amber" onClick={() => setCurrentStep("3b")}>
              开始计时 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 3b: Body timer
  if (currentStep === "3b") {
    return (
      <div>
        <PhaseBar phases={RECOVERY_PHASE_LABELS} current={stepToDot(currentStep)} accent="amber" />
        <Card>
          <CardHeader
            title={store.bodyActivity ? BODY_ACTIVITIES.find((a) => a.key === store.bodyActivity)?.title ?? "身体活动" : "身体活动"}
            subtitle="让身体接管注意力"
          />
          <RingTimer
            timerKey="recovery-body"
            totalSeconds={store.bodyDuration * 60}
            label="身体活动"
            onSkip={() => setCurrentStep(4)}
          />
        </Card>
      </div>
    );
  }

  // Step 4: Cooldown
  if (currentStep === 4) {
    return (
      <div>
        <PhaseBar phases={RECOVERY_PHASE_LABELS} current={stepToDot(currentStep)} accent="amber" />
        <Card>
          <CardHeader stepTag="STEP 4" title="静态降温 · 3-5 分钟" subtitle="从运动状态过渡到工作状态。" />
          <DoDont
            doText="闭眼、听纯音乐、看窗外、缓慢呼吸、什么都不做"
            dontText="刷手机、看视频、打开社交媒体、检查消息"
          />
          <div className="mb-4">
            <p className="text-xs text-muted mb-2">时长</p>
            <ChipGroup
              chips={COOL_DURATION_CHIPS}
              selected={String(store.coolDuration)}
              onSelect={(v) => setField("coolDuration", Number(v))}
            />
          </div>
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => goPrev()}>
              ← 返回
            </Button>
            <Button accent="amber" onClick={() => setCurrentStep("4b")}>
              开始降温 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 4b: Cool timer
  if (currentStep === "4b") {
    return (
      <div>
        <PhaseBar phases={RECOVERY_PHASE_LABELS} current={stepToDot(currentStep)} accent="amber" />
        <Card>
          <CardHeader title="静态降温" subtitle="闭眼、听歌、看窗外、缓慢呼吸" />
          <RingTimer
            timerKey="recovery-cool"
            totalSeconds={store.coolDuration * 60}
            label="降温"
            onSkip={() => setCurrentStep(5)}
          />
        </Card>
      </div>
    );
  }

  // Step 5: Check recovery
  if (currentStep === 5) {
    return (
      <div>
        <PhaseBar phases={RECOVERY_PHASE_LABELS} current={stepToDot(currentStep)} accent="amber" />
        <Card>
          <CardHeader stepTag="STEP 5" title="检查恢复程度" subtitle="诚实地评估当前的认知状态。" />
          <div className="space-y-3 mb-4">
            <VerdictCard
              icon="✅"
              title="可以继续"
              description="头脑清醒，注意力可以集中"
              action="→ 回到工作"
              selected={store.verdict === "go"}
              onClick={() => setField("verdict", "go")}
            />
            <VerdictCard
              icon="🔄"
              title="仍感脑胀"
              description="还有些模糊，需要更多时间"
              action="→ 再休息 10 分钟"
              selected={store.verdict === "rest"}
              onClick={() => setField("verdict", "rest")}
            />
            <VerdictCard
              icon="⏸️"
              title="明显困倦"
              description="注意力无法恢复，不适合高强度工作"
              action="→ 今天停止高强度任务"
              selected={store.verdict === "stop"}
              onClick={() => setField("verdict", "stop")}
            />
          </div>
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => goPrev()}>
              ← 返回
            </Button>
            <Button accent="amber" onClick={handleSave} disabled={!store.verdict}>
              保存记录 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 6: Completion
  if (currentStep === 6) {
    const verdictLabels: Record<RecoveryVerdict, { icon: string; text: string; followUp: string }> = {
      go: { icon: "✅", text: "可以继续工作", followUp: "回到刚才的断点，从「下一步」开始。" },
      rest: { icon: "🔄", text: "需要多休息一下", followUp: "再给自己 10 分钟。做一件低认知负荷的事，然后再检查一次。" },
      stop: { icon: "⏸️", text: "今天停止高强度", followUp: "把剩下的任务移到明天。现在适合做一些整理、回顾、计划类的低强度工作。" },
    };
    const v = store.verdict ? verdictLabels[store.verdict] : undefined;

    return (
      <div>
        <PhaseBar phases={RECOVERY_PHASE_LABELS} current={stepToDot(currentStep)} accent="amber" />
        <Card>
          <div className="text-center mb-4">
            <div className="text-4xl mb-2">{v?.icon ?? "✅"}</div>
            <h2 className="text-lg font-semibold text-text">{v?.text ?? "恢复完成"}</h2>
          </div>
          {v && (
            <Quote variant="info">{v.followUp}</Quote>
          )}
          <div className="mb-4">
            <p className="text-sm text-text">
              <strong>断点：</strong>{store.whereWasI}
            </p>
            <p className="text-sm text-text">
              <strong>身体活动：</strong>{store.bodyActivity ? BODY_ACTIVITIES.find((a) => a.key === store.bodyActivity)?.title : "—"}（{store.bodyDuration} 分钟）
            </p>
            <p className="text-sm text-text">
              <strong>降温：</strong>{store.coolDuration} 分钟
            </p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <Button accent="amber" onClick={handleCopyForAI}>
              📋 复制给 AI
            </Button>
            <Button variant="secondary" onClick={handleReset}>
              开始新的恢复
            </Button>
            <Link to="/" className="action-link">
              ← 返回首页
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  return null;
}
