import { useEffect, useState } from "react";
import { db } from "../lib/db";
import {
  derivePenalty,
  getRuntimeStatus,
  isMealPenaltyAvailable,
  PENALTY_LABELS,
  violationCount,
} from "../lib/rumination";
import {
  useRuminationRecords,
  useRuminationRewards,
  useUpgradeChallenges,
} from "../hooks/useDB";
import type {
  PenaltyType,
  RuminationRecord,
  RuminationTrigger,
} from "../types";
import { Button } from "../components/ui/Button";
import { Card, CardHeader } from "../components/ui/Card";
import { useUIStore } from "../stores/uiStore";
import {
  CONSTRUCTION_LABELS,
  DAILY_CAPS,
  POINTS_HALF,
  creditedCount,
  halfToPoints,
  localDateKey,
} from "../lib/rumination-rewards";

const triggers: { value: RuminationTrigger; label: string }[] = [
  { value: "relationship", label: "为过去关系伤感、幻想或遗憾" },
  { value: "self_attack", label: "攻击自己：我废了、没救了" },
  { value: "avoidance", label: "自暴自弃后逃避、刷手机或躺着" },
  { value: "old_records", label: "主动翻旧照片、聊天记录或社交媒体" },
];

const challenges = [
  "主动邀请别人吃饭、运动或参加活动",
  "向项目负责人、学长或从业者请教",
  "发布自己的项目、作品或学习成果",
  "投递一个暂时觉得配不上的岗位",
  "参加线下活动并主动认识两个人",
  "独立完成一次没去过地方的新体验",
];
const toDate = (value: Date) =>
  value instanceof Date ? value : new Date(value);
const left = (date: Date | null, now: number) =>
  date ? Math.max(0, Math.ceil((toDate(date).getTime() - now) / 1000)) : 0;
const format = (seconds: number) =>
  `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

export default function RuminationInterceptor() {
  const records = useRuminationRecords() ?? [];
  const challengesData = useUpgradeChallenges() ?? [];
  const rewards = useRuminationRewards();
  const showToast = useUIStore((s) => s.showToast);
  const [now, setNow] = useState(Date.now());
  const [mode, setMode] = useState<"home" | "report" | "cut" | "challenge">(
    "home",
  );
  const [selectedTriggers, setSelectedTriggers] = useState<RuminationTrigger[]>(
    [],
  );
  const [summary, setSummary] = useState("");
  const [duration, setDuration] = useState(4);
  const [state, setState] = useState({
    importantTaskPending: true,
    exercisedToday: false,
    strengthTrainedToday: false,
  });
  const [actualPenalty, setActualPenalty] = useState<PenaltyType | null>(null);
  const [changeReason, setChangeReason] = useState("");
  const [output, setOutput] = useState("");
  const [challengeTitle, setChallengeTitle] = useState(challenges[0]);
  const [checks, setChecks] = useState({
    legal: false,
    safe: false,
    valuable: false,
  });
  const [cutDuration, setCutDuration] = useState("under1");
  const [cutAction, setCutAction] = useState("");
  const [cutIntegrity, setCutIntegrity] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    db.ruminationRecords
      .toArray()
      .then((all) =>
        all
          .filter(
            (r) =>
              r.status === "pending" && getRuntimeStatus(r) === "escalated",
          )
          .forEach((r) =>
            db.ruminationRecords.update(r.id!, { status: "escalated" }),
          ),
      );
  }, [now]);

  const active = records.find((r) =>
    ["pending", "running", "review", "escalated"].includes(
      getRuntimeStatus(r, new Date(now)),
    ),
  );
  const count = violationCount(records, new Date(now));
  const activeChallenge = challengesData.find(
    (c) =>
      c.status === "active" ||
      c.status === "selecting" ||
      c.status === "overdue",
  );
  const recommended = derivePenalty(state);
  const mealAvailable = isMealPenaltyAvailable(records, new Date(now));

  const recordCut = async () => {
    if (!cutAction.trim() || !cutIntegrity)
      return showToast("填写立即转向的现实动作，并完成诚信确认。");
    const dateKey = localDateKey();
    const recordId = crypto.randomUUID();
    const hasMainTask = rewards?.mainTasks.some(
      (task) => task.dateKey === dateKey,
    );
    const countToday = rewards
      ? creditedCount(rewards.construction, "cut", dateKey)
      : DAILY_CAPS.cut;
    const pointsHalf =
      hasMainTask && countToday < DAILY_CAPS.cut ? POINTS_HALF.cut : 0;
    await db.transaction(
      "rw",
      db.ruminationRecords,
      db.constructionRecords,
      db.pointLedger,
      async () => {
        await db.ruminationRecords.add({
          legacyId: recordId,
          createdAt: new Date(),
          kind: "cut",
          triggers: [],
          summary: `及时切断（${cutDuration === "under1" ? "少于1分钟" : cutDuration === "1to2" ? "1–2分钟" : "2–3分钟"}）`,
          durationMinutes:
            cutDuration === "under1" ? 0.5 : cutDuration === "1to2" ? 1.5 : 2.5,
          importantTaskPending: false,
          exercisedToday: false,
          strengthTrainedToday: false,
          recommendedPenalty: null,
          actualPenalty: null,
          changeReason: "",
          status: "completed",
          startDeadlineAt: null,
          startedAt: null,
          executionEndsAt: null,
          output: cutAction,
        });
        await db.constructionRecords.add({
          legacyId: crypto.randomUUID(),
          dateKey,
          createdAt: new Date(),
          occurredAt: new Date(),
          endedAt: null,
          type: "cut",
          source: "manual",
          sourceId: recordId,
          output: cutAction,
          integrityConfirmed: true,
          status: "completed",
          pointsHalf,
          pointsReason: pointsHalf
            ? "每日前两次及时中断"
            : hasMainTask
              ? "今日及时中断计分已达上限"
              : "尚未定义今日最低主线",
          lockedAt: null,
        });
        if (pointsHalf)
          await db.pointLedger.add({
            legacyId: crypto.randomUUID(),
            dateKey,
            createdAt: new Date(),
            amountHalf: pointsHalf,
            kind: "earn",
            sourceType: "cut",
            sourceId: recordId,
            note: CONSTRUCTION_LABELS.cut,
          });
      },
    );
    setCutAction("");
    setCutIntegrity(false);
    setMode("home");
    showToast(
      pointsHalf
        ? `成功中断，+${halfToPoints(pointsHalf)} 分。`
        : "已记录成功中断，不计违规。",
    );
  };
  const createViolation = async () => {
    if (!selectedTriggers.length || duration <= 3)
      return showToast("选择触发类型，并确认持续超过 3 分钟。");
    const penalty = actualPenalty ?? recommended;
    if (penalty === "meal" && !mealAvailable)
      return showToast("滚动 30 天内减脂餐已使用两次，请选择真实行动。");
    if (penalty !== recommended && !changeReason.trim())
      return showToast("改选处罚需要写明客观原因。");
    const before = count;
    await db.ruminationRecords.add({
      legacyId: crypto.randomUUID(),
      createdAt: new Date(),
      kind: "violation",
      triggers: selectedTriggers,
      summary,
      durationMinutes: duration,
      ...state,
      recommendedPenalty: recommended,
      actualPenalty: penalty,
      changeReason,
      status: "pending",
      startDeadlineAt: new Date(Date.now() + 10 * 60_000),
      startedAt: null,
      executionEndsAt: null,
      output: "",
    });
    if (before === 9 && !activeChallenge)
      await db.upgradeChallenges.add({
        legacyId: crypto.randomUUID(),
        createdAt: new Date(),
        title: "",
        status: "selecting",
        dueAt: null,
        legalConfirmed: false,
        safetyConfirmed: false,
        valueConfirmed: false,
        outcome: "",
        changeReason: "",
      });
    setMode("home");
    setSelectedTriggers([]);
    setSummary("");
    setActualPenalty(null);
    setChangeReason("");
    showToast("处罚已生成：10 分钟内开始执行。");
  };
  const start = async (record: RuminationRecord) => {
    const status = getRuntimeStatus(record, new Date(now));
    const isDouble = status === "escalated";
    await db.ruminationRecords.update(record.id!, {
      status: "running",
      startedAt: new Date(),
      executionEndsAt: new Date(Date.now() + 30 * 60_000),
      actualPenalty: isDouble ? "focus" : record.actualPenalty,
      output: isDouble ? "超时升级：第 1 个番茄钟。" : record.output,
    });
  };
  const complete = async (record: RuminationRecord) => {
    if (!output.trim()) return showToast("填写实际产出后才能完成。");
    const type = record.actualPenalty;
    const dateKey = localDateKey();
    const hasMainTask = rewards?.mainTasks.some(
      (task) => task.dateKey === dateKey,
    );
    const eligible = !record.isCompensation && type && hasMainTask;
    const countToday =
      eligible && rewards
        ? creditedCount(rewards.construction, type, dateKey)
        : 0;
    const pointsHalf =
      eligible && countToday < DAILY_CAPS[type] ? POINTS_HALF[type] : 0;
    await db.transaction(
      "rw",
      db.ruminationRecords,
      db.constructionRecords,
      db.pointLedger,
      async () => {
        await db.ruminationRecords.update(record.id!, {
          status: "completed",
          output,
        });
        if (type) {
          const constructionId = crypto.randomUUID();
          await db.constructionRecords.add({
            legacyId: constructionId,
            dateKey,
            createdAt: new Date(),
            occurredAt: record.startedAt ?? new Date(),
            endedAt: new Date(),
            type,
            source: "penalty",
            sourceId: record.legacyId,
            output,
            integrityConfirmed: true,
            status: type === "meal" ? "pending_confirmation" : "completed",
            pointsHalf: type === "meal" ? 0 : pointsHalf,
            pointsReason: record.isCompensation
              ? "补偿任务不计分"
              : !hasMainTask
                ? "尚未定义今日最低主线"
                : pointsHalf
                  ? "按时完成原始现实建设税"
                  : "今日该行为已达计分上限",
            lockedAt: null,
          });
          if (pointsHalf && type !== "meal")
            await db.pointLedger.add({
              legacyId: crypto.randomUUID(),
              dateKey,
              createdAt: new Date(),
              amountHalf: pointsHalf,
              kind: "earn",
              sourceType: type,
              sourceId: constructionId,
              note: CONSTRUCTION_LABELS[type],
            });
        }
      },
    );
    setOutput("");
    showToast(
      pointsHalf
        ? `现实建设税已完成，+${halfToPoints(pointsHalf)} 分。`
        : "现实建设税已完成。",
    );
  };
  const saveChallenge = async () => {
    if (
      !checks.legal ||
      !checks.safe ||
      !checks.valuable ||
      !challengeTitle.trim()
    )
      return showToast("请完成三项安全确认并选择挑战。");
    const challenge = activeChallenge!;
    await db.upgradeChallenges.update(challenge.id!, {
      title: challengeTitle,
      status: "active",
      dueAt: new Date(Date.now() + 72 * 60 * 60_000),
      legalConfirmed: true,
      safetyConfirmed: true,
      valueConfirmed: true,
    });
    setMode("home");
    showToast("升级挑战已开始，72 小时内完成。");
  };

  if (active) {
    const status = getRuntimeStatus(active, new Date(now));
    const seconds =
      status === "pending"
        ? left(active.startDeadlineAt, now)
        : left(active.executionEndsAt, now);
    return (
      <div className="rumination-page animate-fade-in">
        <Card className="rumination-active">
          <p className="workspace-eyebrow">现实建设税</p>
          <h1>
            {status === "pending"
              ? "10 分钟内开始执行"
              : status === "running"
                ? "正在执行，不暂停"
                : status === "review"
                  ? "时间已到，提交你的结果"
                  : "已超时：升级为两个番茄钟"}
          </h1>
          <div className="rumination-clock" aria-live="polite">
            {status === "review" ? "30:00" : format(seconds)}
          </div>
          <p>
            {status === "escalated"
              ? "现在开始第 1 个 30 分钟番茄钟。"
              : PENALTY_LABELS[active.actualPenalty ?? "focus"]}
          </p>
          <p className="rumination-note">
            不准不吃饭、不准额外力竭训练、不准熬夜。
          </p>
          {(status === "pending" || status === "escalated") && (
            <Button accent="purple" onClick={() => start(active)}>
              {status === "pending" ? "开始执行" : "开始第 1 个番茄钟"}
            </Button>
          )}
          {status === "running" && (
            <p className="rumination-running">
              计时按真实时间继续；可以离开页面，回来会自动恢复。
            </p>
          )}
          {status === "review" && (
            <>
              <textarea
                value={output}
                onChange={(e) => setOutput(e.target.value)}
                placeholder="实际产出：完成接口、修复 Bug、学习一节、跑步 3 公里……"
                className="rumination-input"
              />
              <div className="flex gap-3 flex-wrap">
                <Button accent="purple" onClick={() => complete(active)}>
                  完成并记录
                </Button>
                <Button
                  variant="secondary"
                  onClick={() =>
                    db.ruminationRecords.update(active.id!, {
                      status: "missed",
                    })
                  }
                >
                  标记未完成
                </Button>
              </div>
            </>
          )}
        </Card>
      </div>
    );
  }

  if (mode === "cut")
    return (
      <div className="rumination-page animate-fade-in">
        <Card>
          <CardHeader
            title="你已经及时切断"
            subtitle="记录的是主动停止并转向行动，不是念头本身。"
          />
          <select
            className="rumination-input"
            value={cutDuration}
            onChange={(event) => setCutDuration(event.target.value)}
          >
            <option value="under1">少于1分钟</option>
            <option value="1to2">1–2分钟</option>
            <option value="2to3">2–3分钟</option>
          </select>
          <textarea
            className="rumination-input"
            value={cutAction}
            onChange={(event) => setCutAction(event.target.value)}
            placeholder="接下来立刻做什么现实动作？"
          />
          <label className="rumination-check">
            <input
              type="checkbox"
              checked={cutIntegrity}
              onChange={() => setCutIntegrity(!cutIntegrity)}
            />
            我没有为了赚积分故意继续回想过去
          </label>
          <div className="rumination-actions">
            <Button accent="purple" onClick={recordCut}>
              记录成功切断
            </Button>
            <Button variant="ghost" onClick={() => setMode("home")}>
              返回
            </Button>
          </div>
        </Card>
      </div>
    );
  if (mode === "challenge" || activeChallenge?.status === "selecting")
    return (
      <div className="rumination-page animate-fade-in">
        <Card>
          <CardHeader
            title="第 10 次升级挑战"
            subtitle="在 72 小时内完成一件安全、合法、能增加能力或选择权的事。"
          />
          <select
            value={challengeTitle}
            onChange={(e) => setChallengeTitle(e.target.value)}
            className="rumination-input"
          >
            {challenges.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <input
            value={challengeTitle}
            onChange={(e) => setChallengeTitle(e.target.value)}
            className="rumination-input"
            placeholder="或填写自定义挑战"
          />
          {(
            [
              ["legal", "合法"],
              ["safe", "安全"],
              ["valuable", "能增加能力或选择权"],
            ] as const
          ).map(([key, label]) => (
            <label className="rumination-check" key={key}>
              <input
                type="checkbox"
                checked={checks[key]}
                onChange={() => setChecks({ ...checks, [key]: !checks[key] })}
              />
              我确认挑战{label}
            </label>
          ))}
          <Button accent="purple" onClick={saveChallenge}>
            开始 72 小时挑战
          </Button>
        </Card>
      </div>
    );
  if (mode === "report")
    return (
      <div className="rumination-page animate-fade-in">
        <Card>
          <CardHeader
            title="报告一次超过 3 分钟的反刍"
            subtitle="写最少必要信息，然后立刻进入现实行动。"
          />
          <div className="rumination-choices">
            {triggers.map((item) => (
              <label key={item.value} className="rumination-check">
                <input
                  type="checkbox"
                  checked={selectedTriggers.includes(item.value)}
                  onChange={() =>
                    setSelectedTriggers(
                      selectedTriggers.includes(item.value)
                        ? selectedTriggers.filter((v) => v !== item.value)
                        : [...selectedTriggers, item.value],
                    )
                  }
                />
                {item.label}
              </label>
            ))}
          </div>
          <textarea
            className="rumination-input"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="具体发生了什么（简短即可）"
          />
          <label>
            持续分钟数{" "}
            <input
              type="number"
              min="4"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="rumination-number"
            />
          </label>
          <div className="rumination-choices">
            {(
              [
                ["importantTaskPending", "有重要任务没完成"],
                ["exercisedToday", "今天已经运动"],
                ["strengthTrainedToday", "今天已经练过无氧"],
              ] as const
            ).map(([key, label]) => (
              <label className="rumination-check" key={key}>
                <input
                  type="checkbox"
                  checked={state[key]}
                  onChange={() => setState({ ...state, [key]: !state[key] })}
                />
                {label}
              </label>
            ))}
          </div>
          <p className="rumination-recommend">
            系统推荐：<strong>{PENALTY_LABELS[recommended]}</strong>
          </p>
          <select
            value={actualPenalty ?? recommended}
            onChange={(e) => setActualPenalty(e.target.value as PenaltyType)}
            className="rumination-input"
          >
            <option value="focus">A · 30 分钟番茄钟</option>
            <option value="gym">B · 健身房训练 30 分钟</option>
            <option value="cardio">C · 低强度有氧 30 分钟</option>
            <option value="meal" disabled={!mealAvailable}>
              D · 下一顿正常减脂餐{!mealAvailable ? "（本月已用两次）" : ""}
            </option>
          </select>
          {actualPenalty && actualPenalty !== recommended && (
            <input
              className="rumination-input"
              value={changeReason}
              onChange={(e) => setChangeReason(e.target.value)}
              placeholder="改选原因（当前不具备执行条件等）"
            />
          )}
          <Button accent="purple" onClick={createViolation}>
            生成现实建设税
          </Button>{" "}
          <Button variant="ghost" onClick={() => setMode("home")}>
            返回
          </Button>
        </Card>
      </div>
    );

  const cutToday = records.filter(
    (r) =>
      r.kind === "cut" &&
      toDate(r.createdAt).toDateString() === new Date(now).toDateString(),
  ).length;
  return (
    <div className="rumination-page animate-fade-in">
      <div className="workspace-titlebar">
        <div>
          <p className="workspace-eyebrow">RUMINATION INTERRUPT</p>
          <h1>反刍拦截</h1>
          <p>过去已经无法产生收益。开始反刍，就立刻交 30 分钟现实建设税。</p>
        </div>
      </div>
      <section className="rumination-stats">
        <div>
          <span>今日违规</span>
          <strong>
            {
              records.filter(
                (r) =>
                  r.kind === "violation" &&
                  toDate(r.createdAt).toDateString() ===
                    new Date(now).toDateString(),
              ).length
            }
          </strong>
        </div>
        <div>
          <span>及时切断</span>
          <strong>{cutToday}</strong>
        </div>
        <div>
          <span>滚动 30 天</span>
          <strong>
            {count}
            <small>/10</small>
          </strong>
        </div>
        <div>
          <span>升级挑战</span>
          <strong>{activeChallenge ? "进行中" : "—"}</strong>
        </div>
      </section>
      <Card>
        <CardHeader
          title="立即中断"
          subtitle="念头闪过并立刻行动，不算违规。持续超过 3 分钟才进入处罚流程。"
        />
        <div className="rumination-actions">
          <Button accent="purple" onClick={() => setMode("cut")}>
            我已经及时切断
          </Button>
          <Button variant="secondary" onClick={() => setMode("report")}>
            已持续超过 3 分钟
          </Button>
          {activeChallenge && (
            <Button variant="ghost" onClick={() => setMode("challenge")}>
              处理升级挑战
            </Button>
          )}
        </div>
      </Card>
      <Card>
        <h2 className="text-lg font-bold">拦截只做一件事：尽快回到现实</h2>
        <ol className="rumination-rules">
          <li>3 分钟内主动中断并转向行动，记录为一次成功拦截。</li>
          <li>持续超过 3 分钟，立即进入现实建设税流程。</li>
          <li>不准不吃饭、不准额外力竭训练、不准熬夜。</li>
        </ol>
      </Card>
    </div>
  );
}
