import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useHardStartStore } from "../stores/toolStores/hardStartStore";
import { useUIStore } from "../stores/uiStore";
import { db } from "../lib/db";
import { Card, CardHeader } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { TextField } from "../components/ui/TextField";
import { CheckItem } from "../components/ui/CheckItem";
import { OptionCard } from "../components/ui/OptionCard";
import { ChipGroup } from "../components/ui/ChipGroup";
import { DoDont } from "../components/ui/DoDont";
import { ControlCard } from "../components/ui/ControlCard";
import { FlowDiagram } from "../components/ui/FlowDiagram";
import { Quote } from "../components/ui/Quote";
import { PhaseBar } from "../components/stepper/PhaseBar";
import { RingTimer } from "../components/timer/RingTimer";
import { copyToClipboard, formatDateCN } from "../lib/utils";
import { RESISTANCE_LABELS, HARDSTART_PHASE_LABELS, EXPERIMENT_TEMPLATES, RECORD_LIMIT } from "../lib/constants";
import type { HardStartResistance, HardStartVerdict } from "../types";

const CUT_CHECKS = [
  { key: "game", label: "关闭游戏" },
  { key: "video", label: "关闭视频/直播" },
  { key: "chat", label: "关闭聊天/社交媒体" },
  { key: "phone", label: "手机放远" },
  { key: "tabs", label: "关闭无关标签页" },
];

const DURATION_CHIPS = [
  { label: "10 分钟", value: "10" },
  { label: "20 分钟", value: "20" },
  { label: "30 分钟", value: "30" },
];

const VERDICTS: { key: HardStartVerdict; icon: string; title: string; desc: string; action: string }[] = [
  { key: "go", icon: "✅", title: "可以继续", desc: "找到了节奏，准备继续推进", action: "→ 继续下一步" },
  { key: "stuck", icon: "🚧", title: "遇到困难", desc: "做了但遇到了具体障碍", action: "→ 记录障碍，调整策略" },
  { key: "stop", icon: "⏸️", title: "不适合今天", desc: "启动后发现今天状态不对", action: "→ 停止，换个任务" },
  { key: "later", icon: "🕐", title: "延后处理", desc: "确认重要但不急，排到后面", action: "→ 记录到待办" },
];

function stepToDot(step: number | string): number {
  if (typeof step === "number") {
    const map: Record<number, number> = { 0: -1, 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 7 };
    return map[step] ?? -1;
  }
  return step === "7b" ? 6 : 7;
}

export default function HardStart() {
  const store = useHardStartStore();
  const setTool = useUIStore((s) => s.setTool);
  const showToast = useUIStore((s) => s.showToast);

  useEffect(() => {
    setTool("hard-start", "purple");
  }, [setTool]);

  const { currentStep, setCurrentStep, goNext, goPrev, setField, toggleCheck, reset } = store;

  const resistanceOptions = Object.entries(RESISTANCE_LABELS).map(([key, val]) => ({
    key: key as HardStartResistance,
    ...val,
  }));

  const handleSave = async () => {
    const legacyId = `hs_${Date.now()}`;
    await db.hardStartRecords.add({
      legacyId,
      createdAt: new Date(),
      topic: store.topic,
      purpose: store.purpose,
      reconOnly: store.reconOnly,
      cutOffChecks: store.cutOffChecks,
      allowBad: store.allowBad,
      resistance: store.resistance,
      experiment: store.experiment,
      firstAction: store.firstAction,
      durationMin: store.durationMin,
      actualMin: store.actualMin,
      done: store.done,
      blocker: store.blocker,
      nextStep: store.nextStep,
      verdict: store.verdict,
    });
    const count = await db.hardStartRecords.count();
    if (count > RECORD_LIMIT) {
      const oldest = await db.hardStartRecords.orderBy("createdAt").first();
      if (oldest?.id) await db.hardStartRecords.delete(oldest.id);
    }
    await db.activityLog.add({ tool: "hard-start", event: "complete", createdAt: new Date() });
    showToast("启动记录已保存，可在历史记录中查看");
    setCurrentStep(9);
  };

  const handleCopyForAI = async () => {
    const r = store;
    const text = `【难事启动记录】\n日期：${formatDateCN(new Date())}\n主题：${r.topic}\n用途：${r.purpose}\n阻力：${r.resistance ? RESISTANCE_LABELS[r.resistance].title : "未选择"}\n实验：${r.experiment}\n第一动作：${r.firstAction}\n时长：${r.durationMin} 分钟（实际 ${r.actualMin} 分钟）\n做了什么：${r.done}\n卡点：${r.blocker}\n下一步：${r.nextStep}\n判断：${r.verdict || "未判断"}`;
    const ok = await copyToClipboard(text);
    showToast(ok ? "已复制到剪贴板" : "复制失败");
  };

  // Step 0: Landing
  if (currentStep === 0) {
    return (
      <div>
        <Card>
          <CardHeader
            title="难事启动 · 7 分钟"
            subtitle="把「不确定、可能没用、不会做、不想动」压缩成一个 20 分钟的可控实验。"
          />
          <FlowDiagram
            steps={[
              { label: "关刺激", text: "切断分心" },
              { label: "验证用途", text: "值得做吗" },
              { label: "找阻力", text: "具体卡在哪" },
              { label: "改实验", text: "20 分钟实验" },
              { label: "定义动作", text: "第一个动作" },
            ]}
          />
          <TextField
            label="你要启动的事情是什么？"
            placeholder="给这件事一个名字"
            value={store.topic}
            onChange={(e) => setField("topic", e.target.value)}
          />
          <div className="flex justify-between items-center">
            <Link to="/" className="action-link">
              ← 返回首页
            </Link>
            <Button accent="purple" onClick={() => goNext()} disabled={!store.topic.trim()}>
              开始启动 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 1: Cut stimulus
  if (currentStep === 1) {
    return (
      <div>
        <PhaseBar phases={HARDSTART_PHASE_LABELS} current={stepToDot(currentStep)} accent="purple" />
        <Card>
          <CardHeader stepTag="STEP 1" title="关掉刺激源" subtitle="在启动之前，先把分心的东西关掉。" />
          <div className="space-y-2 mb-4">
            {CUT_CHECKS.map((c) => (
              <CheckItem
                key={c.key}
                label={c.label}
                checked={store.cutOffChecks.includes(c.key)}
                onClick={() => toggleCheck(c.key)}
              />
            ))}
          </div>
          <Quote variant="warn">不是「等一下再关」—— 现在就关。刺激源的存在本身就在消耗你的启动能量。</Quote>
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => goPrev()}>
              ← 返回
            </Button>
            <Button accent="purple" onClick={() => goNext()}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 2: Validate purpose
  if (currentStep === 2) {
    return (
      <div>
        <PhaseBar phases={HARDSTART_PHASE_LABELS} current={stepToDot(currentStep)} accent="purple" />
        <Card>
          <CardHeader stepTag="STEP 2" title="这件事值得做吗？" subtitle="不是怀疑自己 —— 是确认这件事本身有意义。" />
          <DoDont
            doText="写「做完这件事之后，什么是不同的？」—— 用可验证的结果来定义价值"
            dontText="写「我想变好」「我应该做」—— 模糊的自我期待不是用途"
          />
          <TextField
            label="这件事做完后，什么是不同的？（可验证的用途）"
            hint="越具体越好。不是为了给别人看，是给你自己看的。"
            value={store.purpose}
            onChange={(e) => setField("purpose", e.target.value)}
          />
          <div className="mb-4">
            <CheckItem
              label="我说不出用途 —— 改成 20 分钟信息收集任务"
              checked={store.reconOnly}
              onClick={() => setField("reconOnly", !store.reconOnly)}
            />
          </div>
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => goPrev()}>
              ← 返回
            </Button>
            <Button accent="purple" onClick={() => goNext()}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 3: Find resistance
  if (currentStep === 3) {
    return (
      <div>
        <PhaseBar phases={HARDSTART_PHASE_LABELS} current={stepToDot(currentStep)} accent="purple" />
        <Card>
          <CardHeader stepTag="STEP 3" title="找到真正的阻力" subtitle="「不想做」太模糊了。具体是卡在哪里？" />
          <div className="space-y-2 mb-4">
            {resistanceOptions.map((opt) => (
              <OptionCard
                key={opt.key}
                title={opt.title}
                description={opt.desc}
                hint={opt.hint}
                selected={store.resistance === opt.key}
                onClick={() => setField("resistance", opt.key)}
              />
            ))}
          </div>
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => goPrev()}>
              ← 返回
            </Button>
            <Button accent="purple" onClick={() => goNext()} disabled={!store.resistance}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 4: Experiment
  if (currentStep === 4) {
    return (
      <div>
        <PhaseBar phases={HARDSTART_PHASE_LABELS} current={stepToDot(currentStep)} accent="purple" />
        <Card>
          <CardHeader stepTag="STEP 4" title="改成 20 分钟实验" subtitle="不是「完成它」，是「试 20 分钟」。实验没有失败，只有结果。" />
          <div className="mb-3 flex flex-wrap gap-2">
            {EXPERIMENT_TEMPLATES.map((t, i) => (
              <span
                key={i}
                onClick={() => setField("experiment", t)}
                className="inline-flex min-h-11 items-center px-4 py-2 rounded-full text-sm font-semibold bg-card border-border text-text border hover:border-accent-purple cursor-pointer transition"
              >
                {t.slice(0, 30)}…
              </span>
            ))}
          </div>
          <TextField
            label="你的 20 分钟实验"
            hint="写清楚：试什么、怎么试、试完了怎么判断"
            value={store.experiment}
            onChange={(e) => setField("experiment", e.target.value)}
          />
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => goPrev()}>
              ← 返回
            </Button>
            <Button accent="purple" onClick={() => goNext()}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 5: First action
  if (currentStep === 5) {
    return (
      <div>
        <PhaseBar phases={HARDSTART_PHASE_LABELS} current={stepToDot(currentStep)} accent="purple" />
        <Card>
          <CardHeader stepTag="STEP 5" title="定义第一个可见动作" subtitle="不是「开始做 X」—— 是「打开文件，写下第一句话」这种粒度。" />
          <TextField
            label="第一个具体动作"
            hint="5 分钟以内能完成的那种"
            value={store.firstAction}
            onChange={(e) => setField("firstAction", e.target.value)}
          />
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => goPrev()}>
              ← 返回
            </Button>
            <Button accent="purple" onClick={() => goNext()} disabled={!store.firstAction.trim()}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 6: Allow bad
  if (currentStep === 6) {
    return (
      <div>
        <PhaseBar phases={HARDSTART_PHASE_LABELS} current={stepToDot(currentStep)} accent="purple" />
        <Card>
          <CardHeader stepTag="STEP 6" title="允许烂版本" subtitle="第一版的任务不是优秀，而是暴露问题。" />
          <CheckItem
            label="我接受这个版本可能很烂。暴露问题就是产出。"
            checked={store.allowBad}
            onClick={() => setField("allowBad", !store.allowBad)}
          />
          <div className="flex justify-between items-center mt-4">
            <Button variant="secondary" onClick={() => goPrev()}>
              ← 返回
            </Button>
            <Button accent="purple" onClick={() => goNext()}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 7: Launch
  if (currentStep === 7) {
    return (
      <div>
        <PhaseBar phases={HARDSTART_PHASE_LABELS} current={stepToDot(currentStep)} accent="purple" />
        <Card>
          <CardHeader stepTag="STEP 7" title="启动" subtitle="所有准备工作已经完成。开始计时。" />
          <Quote variant="success">
            <strong>实验：</strong>{store.experiment}<br />
            <strong>第一动作：</strong>{store.firstAction}
          </Quote>
          <div className="mb-4">
            <p className="text-xs text-muted mb-2">时长</p>
            <ChipGroup
              chips={DURATION_CHIPS}
              selected={String(store.durationMin)}
              onSelect={(v) => setField("durationMin", Number(v))}
            />
          </div>
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => goPrev()}>
              ← 返回
            </Button>
            <Button accent="purple" onClick={() => setCurrentStep("7b")}>
              开始计时 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 7b: Timer
  if (currentStep === "7b") {
    return (
      <div>
        <PhaseBar phases={HARDSTART_PHASE_LABELS} current={stepToDot(currentStep)} accent="purple" />
        <Card>
          <CardHeader title="执行中" subtitle={`实验：${store.experiment.slice(0, 50)}…`} />
          <RingTimer
            timerKey="hardstart-run"
            totalSeconds={store.durationMin * 60}
            label="专注"
            onSkip={() => setCurrentStep(8)}
          />
        </Card>
      </div>
    );
  }

  // Step 8: Evidence
  if (currentStep === 8) {
    return (
      <div>
        <PhaseBar phases={HARDSTART_PHASE_LABELS} current={stepToDot(currentStep)} accent="purple" />
        <Card>
          <CardHeader stepTag="STEP 8" title="记录实验数据" subtitle="实验完成了。不管结果如何，都是数据。" />
          <ControlCard number={1} title="你实际做了什么？">
            <TextField label="" value={store.done} onChange={(e) => setField("done", e.target.value)} />
          </ControlCard>
          <ControlCard number={2} title="遇到了什么障碍？">
            <TextField label="" value={store.blocker} onChange={(e) => setField("blocker", e.target.value)} />
          </ControlCard>
          <ControlCard number={3} title="下一步？">
            <TextField label="" value={store.nextStep} onChange={(e) => setField("nextStep", e.target.value)} />
          </ControlCard>
          <p className="text-xs text-muted mb-3">判断</p>
          <div className="space-y-2 mb-4">
            {VERDICTS.map((v) => (
              <OptionCard
                key={v.key}
                title={`${v.icon} ${v.title}`}
                description={v.desc}
                hint={v.action}
                selected={store.verdict === v.key}
                onClick={() => setField("verdict", v.key)}
              />
            ))}
          </div>
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => goPrev()}>
              ← 返回
            </Button>
            <Button accent="purple" onClick={handleSave} disabled={!store.verdict}>
              保存记录 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 9: Done
  if (currentStep === 9) {
    const v = VERDICTS.find((x) => x.key === store.verdict);
    return (
      <div>
        <PhaseBar phases={HARDSTART_PHASE_LABELS} current={stepToDot(currentStep)} accent="purple" />
        <Card>
          <div className="text-center mb-4">
            <div className="text-4xl mb-2">{v?.icon ?? "✅"}</div>
            <h2 className="text-lg font-semibold text-text">实验完成</h2>
            <p className="text-sm text-muted mt-1">判断：{v?.title}</p>
          </div>
          <div className="mb-4 text-sm text-text space-y-1">
            <p><strong>主题：</strong>{store.topic}</p>
            <p><strong>做了什么：</strong>{store.done}</p>
            <p><strong>下一步：</strong>{store.nextStep}</p>
          </div>
          <div className="flex gap-3 flex-wrap">
            <Button accent="purple" onClick={handleCopyForAI}>
              📋 复制给 AI
            </Button>
            <Button variant="secondary" onClick={() => { reset(); setCurrentStep(0); }}>
              开始新的启动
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
