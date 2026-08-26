import { useMemo, useState } from "react";
import {
  CATEGORY_LABELS,
  MAINTENANCE_DAILY_CAP_MIN,
  MAX_RECOMMENDED_MIN,
  PLANNED_MINUTE_OPTIONS,
  checkTaskTitle,
} from "../../lib/effort";
import type { EffortCategory, EffortDayPlan, EffortTask } from "../../types/effort";

const CATEGORY_ORDER: EffortCategory[] = [
  "main_tech", "course", "interview", "fitness", "social", "maintenance", "other",
];

interface Props {
  plan: EffortDayPlan | undefined;
  todayTasks: EffortTask[];
  maintenanceMin: number;
  onStart: (input: {
    category: EffortCategory;
    title: string;
    standard: string;
    plannedMinutes: number;
    planItemId: string | null;
  }) => void;
}

export function EffortStartForm({ plan, todayTasks, maintenanceMin, onStart }: Props) {
  const [category, setCategory] = useState<EffortCategory>("main_tech");
  const [title, setTitle] = useState("");
  const [standard, setStandard] = useState("");
  const [planned, setPlanned] = useState(45);
  const [custom, setCustom] = useState("");
  const [planItemId, setPlanItemId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [dupAck, setDupAck] = useState(false);

  const plannedMinutes = planned === -1 ? Number(custom) || 0 : planned;

  // 反作弊：相同任务名称短时间内重复创建
  const duplicate = useMemo(() => {
    const value = title.trim();
    if (value.length < 4) return null;
    const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
    return todayTasks.find(
      (t) => !t.deletedAt && t.title.trim() === value && t.startedAt.getTime() >= twoHoursAgo,
    ) ?? null;
  }, [title, todayTasks]);

  const maintenanceBlocked =
    category === "maintenance" && maintenanceMin >= MAINTENANCE_DAILY_CAP_MIN;

  const submit = () => {
    const titleCheck = checkTaskTitle(title);
    if (!titleCheck.ok) {
      setError(titleCheck.reason);
      return;
    }
    if (standard.trim().length < 5) {
      setError("请填写本次任务的最低完成标准，例如「单元测试通过」。");
      return;
    }
    if (plannedMinutes < 5) {
      setError("预计时长至少 5 分钟。");
      return;
    }
    if (duplicate && !dupAck) {
      setError("");
      setDupAck(true);
      return;
    }
    setError("");
    onStart({ category, title: title.trim(), standard: standard.trim(), plannedMinutes, planItemId });
    setTitle("");
    setStandard("");
    setPlanItemId(null);
    setDupAck(false);
  };

  return (
    <section className="effort-panel effort-start">
      <div className="effort-panel-heading">
        <div>
          <span>开始任务</span>
          <h2>先定义可验证的任务，再开始计时</h2>
        </div>
      </div>

      <div className="effort-field">
        <label>任务分类</label>
        <div className="effort-chips">
          {CATEGORY_ORDER.map((key) => (
            <button
              key={key}
              type="button"
              className={category === key ? "active" : ""}
              onClick={() => setCategory(key)}
            >
              {CATEGORY_LABELS[key]}
            </button>
          ))}
        </div>
        {category === "maintenance" && (
          <p className="effort-hint warn">
            系统维护单独统计，不计入主线投入。今日已用 {maintenanceMin} / {MAINTENANCE_DAILY_CAP_MIN} 分钟。
          </p>
        )}
      </div>

      {plan && plan.items.length > 0 && (
        <div className="effort-field">
          <label>关联今日主线任务（可选）</label>
          <div className="effort-chips">
            <button
              type="button"
              className={planItemId === null ? "active" : ""}
              onClick={() => setPlanItemId(null)}
            >
              不关联
            </button>
            {plan.items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={planItemId === item.id ? "active" : ""}
                onClick={() => setPlanItemId(item.id)}
              >
                {item.title}
                {item.doneAt ? " ✓" : ""}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="effort-field">
        <label>具体任务</label>
        <input
          type="text"
          value={title}
          placeholder="完成用户登录接口 / 完成链表反转 5 道题"
          onChange={(e) => {
            setTitle(e.target.value);
            setError("");
            setDupAck(false);
          }}
        />
        <p className="effort-hint">必须具体、可验证。「学 Go」「写代码」「提升自己」不能开始计时。</p>
      </div>

      <div className="effort-field">
        <label>最低完成标准</label>
        <input
          type="text"
          value={standard}
          placeholder="接口能够正常返回 Token / 单元测试通过 / 提交一次 Git commit"
          onChange={(e) => {
            setStandard(e.target.value);
            setError("");
          }}
        />
      </div>

      <div className="effort-field">
        <label>预计时长</label>
        <div className="effort-chips">
          {PLANNED_MINUTE_OPTIONS.map((min) => (
            <button
              key={min}
              type="button"
              className={planned === min ? "active" : ""}
              onClick={() => setPlanned(min)}
            >
              {min} 分钟
            </button>
          ))}
          <button type="button" className={planned === -1 ? "active" : ""} onClick={() => setPlanned(-1)}>
            自定义
          </button>
          {planned === -1 && (
            <input
              className="effort-inline-input"
              type="number"
              min={5}
              max={480}
              value={custom}
              placeholder="分钟"
              onChange={(e) => setCustom(e.target.value)}
            />
          )}
        </div>
        {plannedMinutes > MAX_RECOMMENDED_MIN && (
          <p className="effort-hint warn">
            单次深度工作不建议超过 {MAX_RECOMMENDED_MIN} 分钟。可以拆成两段。
          </p>
        )}
      </div>

      {duplicate && (
        <p className="effort-hint warn">
          2 小时内已创建过同名任务「{duplicate.title}」。是否在拆分小任务刷数量？
          {dupAck ? "再点一次「开始计时」确认继续。" : ""}
        </p>
      )}

      {error && <p className="effort-error">{error}</p>}
      {maintenanceBlocked && (
        <p className="effort-error">
          继续优化系统正在挤占主线任务，请停止维护并返回主线。
        </p>
      )}

      <button className="effort-primary" onClick={submit} disabled={maintenanceBlocked}>
        开始计时
      </button>
    </section>
  );
}
