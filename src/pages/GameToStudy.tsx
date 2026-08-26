import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useGameToStudyStore } from "../stores/toolStores/gameToStudyStore";
import { useUIStore } from "../stores/uiStore";
import { Card, CardHeader } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { TextField } from "../components/ui/TextField";
import { OptionCard } from "../components/ui/OptionCard";
import { DoDont } from "../components/ui/DoDont";
import { ControlCard } from "../components/ui/ControlCard";
import { FlowDiagram } from "../components/ui/FlowDiagram";
import { Quote } from "../components/ui/Quote";
import { PhaseBar } from "../components/stepper/PhaseBar";
import { RingTimer } from "../components/timer/RingTimer";
import { GTS_PHASE_LABELS } from "../lib/constants";
import { RECORD_LIMIT } from "../lib/constants";
import { db } from "../lib/db";

const TASK_OPTIONS = [
  { key: "wash", title: "洗把脸", desc: "用冷水冲脸，改变身体状态" },
  { key: "walk", title: "走一走", desc: "在房间里或外面走几分钟" },
  { key: "water", title: "喝水", desc: "慢慢喝一杯水" },
  { key: "stretch", title: "拉伸", desc: "简单的颈部和肩部拉伸" },
  { key: "tidy", title: "收拾桌面", desc: "把桌面整理干净" },
];

function phaseToDot(phase: number | string): number {
  if (typeof phase === "number") return phase;
  const map: Record<string, number> = { "3b": 3, "4b": 4 };
  return map[phase] ?? 0;
}

export default function GameToStudy() {
  const store = useGameToStudyStore();
  const setTool = useUIStore((s) => s.setTool);
  const showToast = useUIStore((s) => s.showToast);
  const { currentPhase, setCurrentPhase, goNext, setField, toggleTask, reset } = store;

  useEffect(() => {
    setTool("game-to-study", "blue");
  }, [setTool]);

  const handleComplete = async () => {
    await db.gameToStudyRecords.add({
      legacyId: Date.now().toString(36),
      createdAt: new Date(),
      selectedTasks: store.selectedTasks,
      whatHappened: store.whatHappened,
      whatRemaining: store.whatRemaining,
      minVictory: store.minVictory,
      lowDiffTask: store.lowDiffTask,
      mainTask: store.mainTask,
    });
    await db.activityLog.add({
      tool: "game-to-study",
      event: "complete",
      createdAt: new Date(),
    });
    const count = await db.gameToStudyRecords.count();
    if (count > RECORD_LIMIT) {
      const oldest = await db.gameToStudyRecords.orderBy("createdAt").first();
      if (oldest?.id) await db.gameToStudyRecords.delete(oldest.id);
    }
    showToast("切换记录已保存，可在历史记录中查看");
    setCurrentPhase(5);
  };

  // Phase 0: Forced quit
  if (currentPhase === 0) {
    return (
      <div>
        <PhaseBar phases={GTS_PHASE_LABELS} current={-1} accent="blue" />
        <Card>
          <CardHeader
            title="游戏后 60 分钟切换"
            subtitle="从高刺激娱乐平稳过渡回正常学习状态。5 个阶段，逐步降刺激。"
          />
          <FlowDiagram
            steps={[
              { label: "退出", text: "强制退出" },
              { label: "降刺激", text: "低刺激过渡" },
              { label: "重建控制", text: "写下三件事" },
              { label: "低难度", text: "微任务启动" },
              { label: "正常学习", text: "回到正轨" },
            ]}
          />
          <Quote variant="warn">
            <strong>Minute 0</strong> — 游戏结束后，立刻关闭所有游戏相关窗口。不要「再看一眼」。
          </Quote>
          <div className="flex gap-3">
            <Button accent="blue" onClick={() => goNext()}>
              开始切换流程
            </Button>
            <Link to="/" className="action-link">
              ← 返回首页
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  // Phase 1: Lower arousal
  if (currentPhase === 1) {
    return (
      <div>
        <PhaseBar phases={GTS_PHASE_LABELS} current={phaseToDot(currentPhase)} accent="blue" />
        <Card>
          <CardHeader title="Minutes 1-10 · 降刺激" subtitle="用低强度活动替换高刺激输入的惯性。" />
          <div className="space-y-2 mb-4">
            {TASK_OPTIONS.map((t) => (
              <OptionCard
                key={t.key}
                title={t.title}
                description={t.desc}
                selected={store.selectedTasks.includes(t.key)}
                onClick={() => toggleTask(t.key)}
              />
            ))}
          </div>
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => setCurrentPhase(0)}>
              ← 返回
            </Button>
            <Button accent="blue" onClick={() => goNext()}>
              我做了这些 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Phase 2: Regain control
  if (currentPhase === 2) {
    return (
      <div>
        <PhaseBar phases={GTS_PHASE_LABELS} current={phaseToDot(currentPhase)} accent="blue" />
        <Card>
          <CardHeader
            title="Minutes 10-15 · 重建控制感"
            subtitle="用 3 个问题把注意力从游戏拉回到现实中。"
          />
          <ControlCard number={1} title="刚刚发生了什么？">
            <TextField
              label=""
              placeholder="描述游戏后的感受和状态"
              value={store.whatHappened}
              onChange={(e) => setField("whatHappened", e.target.value)}
            />
          </ControlCard>
          <ControlCard number={2} title="今天还剩什么？">
            <TextField
              label=""
              placeholder="列出今天剩下的任务"
              value={store.whatRemaining}
              onChange={(e) => setField("whatRemaining", e.target.value)}
            />
          </ControlCard>
          <ControlCard number={3} title="今天的最小胜利是什么？">
            <TextField
              label=""
              placeholder="今天还能完成的最小事是什么？做到了就可以说今天没有白费。"
              value={store.minVictory}
              onChange={(e) => setField("minVictory", e.target.value)}
            />
          </ControlCard>
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => setCurrentPhase(1)}>
              ← 返回
            </Button>
            <Button accent="blue" onClick={() => goNext()}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Phase 3: Low difficulty
  if (currentPhase === 3) {
    return (
      <div>
        <PhaseBar phases={GTS_PHASE_LABELS} current={phaseToDot(currentPhase)} accent="blue" />
        <Card>
          <CardHeader
            title="Minutes 15-30 · 低难度启动"
            subtitle="从最小阻力的学习任务开始，不需要进入深度专注。"
          />
          <DoDont
            doText="选一个超低门槛的任务：整理笔记、看一页书、列大纲、复习上次学的内容"
            dontText="不要选需要高度集中或创造性的任务。不要一上来就挑战最难的。"
          />
          <TextField
            label="你要做的低难度任务"
            hint="5 分钟内能开始的那种"
            value={store.lowDiffTask}
            onChange={(e) => setField("lowDiffTask", e.target.value)}
          />
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => setCurrentPhase(2)}>
              ← 返回
            </Button>
            <Button accent="blue" onClick={() => setCurrentPhase("3b")}>
              开始 15 分钟 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Phase 3b: Low difficulty timer
  if (currentPhase === "3b") {
    return (
      <div>
        <PhaseBar phases={GTS_PHASE_LABELS} current={phaseToDot(currentPhase)} accent="blue" />
        <Card>
          <CardHeader title="低难度学习" subtitle={store.lowDiffTask || "低门槛任务"} />
          <RingTimer
            timerKey="gts-low"
            totalSeconds={15 * 60}
            label="低难度"
            onSkip={() => setCurrentPhase(4)}
          />
        </Card>
      </div>
    );
  }

  // Phase 4: Normal learning
  if (currentPhase === 4) {
    return (
      <div>
        <PhaseBar phases={GTS_PHASE_LABELS} current={phaseToDot(currentPhase)} accent="blue" />
        <Card>
          <CardHeader
            title="Minutes 30-60 · 正常学习"
            subtitle="过渡完成。现在可以进入正常的专注学习状态。"
          />
          <DoDont
            doText="选择一个有意义但不紧急的任务。你有 25 分钟的完整注意力。"
            dontText="不要切换任务。25 分钟内只做一件事。"
          />
          <TextField
            label="你要集中做的事"
            value={store.mainTask}
            onChange={(e) => setField("mainTask", e.target.value)}
          />
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => setCurrentPhase(3)}>
              ← 返回
            </Button>
            <Button accent="blue" onClick={() => setCurrentPhase("4b")}>
              开始番茄钟 25 分钟 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Phase 4b: Pomodoro
  if (currentPhase === "4b") {
    return (
      <div>
        <PhaseBar phases={GTS_PHASE_LABELS} current={phaseToDot(currentPhase)} accent="blue" />
        <Card>
          <CardHeader title="番茄钟" subtitle={store.mainTask || "专注学习"} />
          <RingTimer
            timerKey="gts-pomodoro"
            totalSeconds={25 * 60}
            label="番茄钟"
            onSkip={handleComplete}
          />
        </Card>
      </div>
    );
  }

  // Phase 5: Completion
  if (currentPhase === 5) {
    return (
      <div>
        <PhaseBar phases={GTS_PHASE_LABELS} current={4} accent="blue" />
        <Card>
          <div className="text-center mb-4">
            <div className="text-4xl mb-2">✅</div>
            <h2 className="text-lg font-semibold text-text">切换完成</h2>
            <p className="text-sm text-muted mt-1">你已经从游戏模式成功切换回学习模式。</p>
          </div>
          <Quote variant="success">
            游戏之后还能回来——这才是长期摆脱高刺激依赖的核心能力。每次成功切换，都在训练你的前额叶。
          </Quote>
          <div className="mb-4 text-sm text-text space-y-1">
            {store.whatRemaining && <p><strong>今天剩余：</strong>{store.whatRemaining}</p>}
            {store.minVictory && <p><strong>最小胜利：</strong>{store.minVictory}</p>}
            {store.lowDiffTask && <p><strong>低难度任务：</strong>{store.lowDiffTask}</p>}
            {store.mainTask && <p><strong>主要任务：</strong>{store.mainTask}</p>}
          </div>
          <div className="flex gap-3">
            <Button accent="blue" onClick={() => { reset(); setCurrentPhase(0); }}>
              开始新的切换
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
