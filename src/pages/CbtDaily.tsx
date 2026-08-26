import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useCbtStore } from "../stores/toolStores/cbtStore";
import { useUIStore } from "../stores/uiStore";
import { db } from "../lib/db";
import { Card, CardHeader } from "../components/ui/Card";
import { Button } from "../components/ui/Button";
import { TextField } from "../components/ui/TextField";
import { OptionCard } from "../components/ui/OptionCard";
import { MoodGrid } from "../components/ui/MoodGrid";
import { Quote } from "../components/ui/Quote";
import { StepDots } from "../components/stepper/StepDots";
import { DISTORTION_LABELS, RECORD_LIMIT } from "../lib/constants";
import type { DistortionKey, ProblemType } from "../types";

const DISTORTIONS = Object.entries(DISTORTION_LABELS).map(([key, label]) => ({
  key: key as DistortionKey,
  label,
}));

const PROBLEM_TYPES: { key: ProblemType; title: string; desc: string; action: string }[] = [
  { key: "solvable", title: "可解决", desc: "有具体行动可以推进", action: "→ 制定行动计划" },
  { key: "pending", title: "待定", desc: "需要等待时机或更多信息", action: "→ 设定何时重新评估" },
  { key: "uncontrollable", title: "不可控", desc: "不在你的控制范围内", action: "→ 练习接纳" },
];

export default function CbtDaily() {
  const store = useCbtStore();
  const setTool = useUIStore((s) => s.setTool);
  const showToast = useUIStore((s) => s.showToast);

  useEffect(() => {
    setTool("cbt", "green");
  }, [setTool]);

  const { currentStep, setCurrentStep, nextStep, prevStep, setField, toggleDistortion } = store;

  const handleSave = async () => {
    const legacyId = Date.now().toString(36);
    await db.cbtRecords.add({
      legacyId,
      createdAt: new Date(),
      updatedAt: new Date(),
      event: store.event,
      autoThought: store.autoThought,
      anxietyBefore: store.anxietyBefore,
      sadnessBefore: store.sadnessBefore,
      shameBefore: store.shameBefore,
      angerBefore: store.angerBefore,
      behavior: store.behavior,
      fact: store.fact,
      interpretation: store.interpretation,
      prediction: store.prediction,
      targetThought: store.targetThought,
      evidenceFor: store.evidenceFor,
      evidenceAgainst: store.evidenceAgainst,
      distortions: store.selectedDistortions,
      friendView: store.friendView,
      confirmed: store.confirmed,
      exaggerated: store.exaggerated,
      accurate: store.accurate,
      actionMini: store.actionMini,
      problemType: store.selectedPType ?? "solvable",
      solvableWhat: store.solvableWhat,
      solvablePlan: store.solvablePlan,
      pendingWhen: store.pendingWhen,
      actionWhat: store.actionWhat,
      actionWhen: store.actionWhen,
      actionDuration: store.actionDuration,
      actionDone: store.actionDone,
      experiment: store.experiment,
      anxietyAfter: store.anxietyAfter,
      sadnessAfter: store.sadnessAfter,
      shameAfter: store.shameAfter,
      angerAfter: store.angerAfter,
      oldThought: store.oldThought,
      newThought: store.newThought,
      actionToday: store.actionToday,
      aiNote: "",
    });
    const count = await db.cbtRecords.count();
    if (count > RECORD_LIMIT) {
      const oldest = await db.cbtRecords.orderBy("createdAt").first();
      if (oldest?.id) await db.cbtRecords.delete(oldest.id);
    }
    await db.activityLog.add({ tool: "cbt", event: "complete", createdAt: new Date() });
    showToast("治疗记录已保存，可在历史记录中查看");
  };

  // Step 0: Landing
  if (currentStep === 0) {
    return (
      <div>
        <StepDots current={0} total={7} />
        <Card>
          <CardHeader
            title="每日 CBT 自我治疗"
            subtitle="认知行为治疗的结构化流程。分离事实与脑内叙事，检查自动想法，形成平衡思维。"
          />
          <Quote>
            规则：① 只管当前这个问题，不解决整个人生
            ② 不知道就写「不知道」，不确定就写「不确定」
            ③ 没有标准答案，只有对你有用的答案
            ④ 情绪没有完全消失也没关系，停止自我攻击本身就是进展
          </Quote>
          <div className="flex gap-3">
            <Button accent="green" onClick={() => setCurrentStep(1)}>
              开始今天治疗
            </Button>
            <Link to="/" className="action-link">
              ← 返回首页
            </Link>
          </div>
        </Card>
      </div>
    );
  }

  // Step 1: Chain
  if (currentStep === 1) {
    return (
      <div>
        <StepDots current={1} total={7} />
        <Card>
          <CardHeader stepTag="STEP 1" title="重建心理链条" subtitle="发生过什么事？脑袋里出现了什么想法？情绪和身体有什么反应？你做了什么？" />
          <TextField
            label="事件（发生了什么？谁、什么、何时、何地）"
            hint="只写客观事实，不加解读"
            value={store.event}
            onChange={(e) => setField("event", e.target.value)}
          />
          <TextField
            label="自动想法（当时脑子里出现了什么话？）"
            hint="那些「完了」「又这样」「我就知道」之类的句子"
            value={store.autoThought}
            onChange={(e) => setField("autoThought", e.target.value)}
          />
          <div className="mb-4">
            <label className="block text-sm font-medium text-text mb-2">情绪强度（0 = 没有，100 = 最强）</label>
            <MoodGrid
              anxiety={store.anxietyBefore}
              sadness={store.sadnessBefore}
              shame={store.shameBefore}
              anger={store.angerBefore}
              onChange={(field, value) => setField(`${field}Before`, value)}
            />
          </div>
          <TextField
            label="你做了什么？（后续行为）"
            hint="想法出现之后你做了什么？回避、拖延、反复确认、攻击自己？"
            value={store.behavior}
            onChange={(e) => setField("behavior", e.target.value)}
          />
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => prevStep()}>
              ← 返回
            </Button>
            <Button accent="green" onClick={() => nextStep()}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 2: Separate
  if (currentStep === 2) {
    return (
      <div>
        <StepDots current={2} total={7} />
        <Card>
          <CardHeader stepTag="STEP 2" title="分离事实、解读和预测" subtitle="把一件事情拆成三层：实际发生了什么、你怎么理解它、你预测接下来会发生什么。" />
          <TextField
            label="事实（一个摄像头能拍到的东西）"
            hint="不加任何解读。不是「他讨厌我」而是「他没有回复我的消息」"
            value={store.fact}
            onChange={(e) => setField("fact", e.target.value)}
          />
          <TextField
            label="解读（你对这个事实的理解）"
            hint="「这说明了什么？」—— 你的版本"
            value={store.interpretation}
            onChange={(e) => setField("interpretation", e.target.value)}
          />
          <TextField
            label="预测（你预测接下来会发生什么）"
            hint="「如果这是真的，接下来会发生什么？」"
            value={store.prediction}
            onChange={(e) => setField("prediction", e.target.value)}
          />
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => prevStep()}>
              ← 返回
            </Button>
            <Button accent="green" onClick={() => nextStep()}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 3: Evidence
  if (currentStep === 3) {
    return (
      <div>
        <StepDots current={3} total={7} />
        <Card>
          <CardHeader stepTag="STEP 3" title="检查自动想法" subtitle="这个想法可靠吗？拿出证据来。然后换一个视角看。" />
          <TextField
            label="要检查的想法（选一条最核心的自动想法）"
            value={store.targetThought}
            onChange={(e) => setField("targetThought", e.target.value)}
          />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
            <TextField
              label="支持这个想法的证据"
              hint="实际发生过的事"
              value={store.evidenceFor}
              onChange={(e) => setField("evidenceFor", e.target.value)}
            />
            <TextField
              label="反对这个想法的证据"
              hint="有没有反例？"
              value={store.evidenceAgainst}
              onChange={(e) => setField("evidenceAgainst", e.target.value)}
            />
          </div>
          <div className="mb-4">
            <p className="text-xs text-muted mb-2">这个想法包含了哪些思维错误？（可多选）</p>
            <div className="flex flex-wrap gap-2">
              {DISTORTIONS.map((d) => (
                <span
                  key={d.key}
                  onClick={() => toggleDistortion(d.key)}
                  className={`inline-flex min-h-11 items-center px-4 py-2 rounded-full text-sm font-semibold cursor-pointer transition border ${
                    store.selectedDistortions.includes(d.key)
                      ? "bg-accent-green text-white border-accent-green"
                      : "bg-card text-text border-border hover:border-accent-green"
                  }`}
                >
                  {d.label}
                </span>
              ))}
            </div>
          </div>
          <TextField
            label="如果是你的好朋友遇到这件事，你会对他/她说什么？"
            hint="把这件事放在别人身上，你的反应会不一样吗？"
            value={store.friendView}
            onChange={(e) => setField("friendView", e.target.value)}
          />
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => prevStep()}>
              ← 返回
            </Button>
            <Button accent="green" onClick={() => nextStep()}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 4: Balanced thought
  if (currentStep === 4) {
    return (
      <div>
        <StepDots current={4} total={7} />
        <Card>
          <CardHeader stepTag="STEP 4" title="形成平衡思维" subtitle="不是「往好处想」—— 是往更接近事实的方向想。" />
          <TextField
            label="可以确认的事实"
            hint="上面收集的证据支持的部分"
            value={store.confirmed}
            onChange={(e) => setField("confirmed", e.target.value)}
          />
          <TextField
            label="可能被夸大的部分"
            hint="自动想法中哪些可能过度了？"
            value={store.exaggerated}
            onChange={(e) => setField("exaggerated", e.target.value)}
          />
          <TextField
            label="更接近真实的平衡说法"
            hint="综合所有证据后，你能说什么？"
            value={store.accurate}
            onChange={(e) => setField("accurate", e.target.value)}
          />
          <TextField
            label="最小第一步（现在就能做的）"
            hint="5 分钟内可以做的一个小动作"
            value={store.actionMini}
            onChange={(e) => setField("actionMini", e.target.value)}
          />
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => prevStep()}>
              ← 返回
            </Button>
            <Button accent="green" onClick={() => nextStep()}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 5: Problem type
  if (currentStep === 5) {
    return (
      <div>
        <StepDots current={5} total={7} />
        <Card>
          <CardHeader stepTag="STEP 5" title="问题分类" subtitle="这个问题属于哪种类型？不同类型需要不同的处理方式。" />
          <div className="space-y-2 mb-4">
            {PROBLEM_TYPES.map((pt) => (
              <OptionCard
                key={pt.key}
                title={pt.title}
                description={pt.desc}
                hint={pt.action}
                selected={store.selectedPType === pt.key}
                onClick={() => setField("selectedPType", pt.key)}
              />
            ))}
          </div>
          {store.selectedPType === "solvable" && (
            <>
              <TextField
                label="要解决什么问题？"
                value={store.solvableWhat}
                onChange={(e) => setField("solvableWhat", e.target.value)}
              />
              <TextField
                label="计划怎么做？"
                value={store.solvablePlan}
                onChange={(e) => setField("solvablePlan", e.target.value)}
              />
            </>
          )}
          {store.selectedPType === "pending" && (
            <TextField
              label="什么时候重新评估？"
              hint="给出一个具体的时间点或条件"
              value={store.pendingWhen}
              onChange={(e) => setField("pendingWhen", e.target.value)}
            />
          )}
          {store.selectedPType === "uncontrollable" && (
            <Quote variant="info">有些事情不在你的控制范围内。认识到这一点本身就是一个重要的治疗结果。今天练习：注意到它，然后把自己的注意力放回到你能控制的事情上。</Quote>
          )}
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => prevStep()}>
              ← 返回
            </Button>
            <Button accent="green" onClick={() => nextStep()}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 6: Prescription
  if (currentStep === 6) {
    return (
      <div>
        <StepDots current={6} total={7} />
        <Card>
          <CardHeader stepTag="STEP 6" title="行为处方" subtitle="制定具体的行动计划。行为要小、要具体、要可以验证。" />
          <TextField
            label="做什么？"
            value={store.actionWhat}
            onChange={(e) => setField("actionWhat", e.target.value)}
          />
          <TextField
            label="什么时候做？"
            value={store.actionWhen}
            onChange={(e) => setField("actionWhen", e.target.value)}
          />
          <TextField
            label="做多久？"
            value={store.actionDuration}
            onChange={(e) => setField("actionDuration", e.target.value)}
          />
          <TextField
            label="做完的标准是什么？"
            hint="怎样算完成？要具体可验证"
            value={store.actionDone}
            onChange={(e) => setField("actionDone", e.target.value)}
          />
          <TextField
            label="行为实验（可选）"
            hint="如果你想验证一个假设，设计一个小实验"
            value={store.experiment}
            onChange={(e) => setField("experiment", e.target.value)}
          />
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => prevStep()}>
              ← 返回
            </Button>
            <Button accent="green" onClick={() => nextStep()}>
              下一步 →
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  // Step 7: Close
  if (currentStep === 7) {
    return (
      <div>
        <StepDots current={7} total={7} />
        <Card>
          <CardHeader stepTag="STEP 7" title="重新评估 + 收尾" subtitle="看看刚才的工作有没有改变你的感受。" />
          <div className="mb-4">
            <label className="block text-sm font-medium text-text mb-2">当前情绪强度</label>
            <MoodGrid
              anxiety={store.anxietyAfter}
              sadness={store.sadnessAfter}
              shame={store.shameAfter}
              anger={store.angerAfter}
              onChange={(field, value) => setField(`${field}After`, value)}
            />
          </div>
          <TextField
            label="旧的自动想法"
            value={store.oldThought}
            onChange={(e) => setField("oldThought", e.target.value)}
          />
          <TextField
            label="新的、更平衡的想法"
            value={store.newThought}
            onChange={(e) => setField("newThought", e.target.value)}
          />
          <TextField
            label="今天你真正要做的一件事"
            hint="具体、可完成、可验证"
            value={store.actionToday}
            onChange={(e) => setField("actionToday", e.target.value)}
          />
          <div className="flex justify-between items-center">
            <Button variant="secondary" onClick={() => prevStep()}>
              ← 返回修改
            </Button>
            <Button accent="green" onClick={handleSave}>
              ✅ 完成治疗
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return null;
}
