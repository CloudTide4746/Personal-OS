import { useState } from "react";
import {
  CATEGORY_LABELS,
  MAINTENANCE_DAILY_CAP_MIN,
  MIN_DAILY_EFFECTIVE_MIN,
  UNLOCK_RULE_LABELS,
  dailySummary,
  entertainmentUnlocked,
  type DayMetrics,
  type RangeStats,
} from "../../lib/effort";
import {
  addPlanItem,
  markPlanItemDone,
  removePlanItem,
  setPlannedDay,
  setTomorrowTop,
  setUnlockRule,
} from "../../hooks/useEffort";
import type { EffortCategory, EffortDayPlan, UnlockRule } from "../../types/effort";

const PLAN_CATEGORIES: EffortCategory[] = ["main_tech", "course", "interview"];
const UNLOCK_ORDER: UnlockRule[] = ["one_task", "sixty_min", "all_plan"];

interface Props {
  dateKey: string;
  metrics: DayMetrics;
  weekStats: RangeStats;
  plan: EffortDayPlan | undefined;
}

export function EffortToday({ dateKey, metrics, weekStats, plan }: Props) {
  const [title, setTitle] = useState("");
  const [standard, setStandard] = useState("");
  const [category, setCategory] = useState<EffortCategory>("main_tech");
  const [tomorrow, setTomorrow] = useState(plan?.tomorrowTop ?? "");

  const unlocked = entertainmentUnlocked(plan, metrics);
  const canAdd = (plan?.items.length ?? 0) < 3;

  const submitPlanItem = async () => {
    if (title.trim().length < 4 || standard.trim().length < 4) return;
    await addPlanItem(dateKey, { title: title.trim(), standard: standard.trim(), category });
    setTitle("");
    setStandard("");
  };

  const drop = async (itemId: string) => {
    const reason = window.prompt("移除主线任务需要填写原因（会保留修改历史）：");
    if (!reason || reason.trim().length < 2) return;
    await removePlanItem(dateKey, itemId, reason.trim());
  };

  return (
    <>
      <section className="effort-kpis" aria-label="今日核心指标">
        <div>
          <span>主线实际投入</span>
          <strong>{metrics.mainActualMin}<i> 分</i></strong>
          <small>计时 {metrics.totalTimedMin} 分</small>
        </div>
        <div>
          <span>主线有效投入</span>
          <strong>{metrics.mainEffectiveMin}<i> 分</i></strong>
          <small>与实际差 {metrics.mainActualMin - metrics.mainEffectiveMin} 分</small>
        </div>
        <div>
          <span>深度投入</span>
          <strong>{metrics.deepMin}<i> 分</i></strong>
          <small>连续 25 分钟以上</small>
        </div>
        <div>
          <span>完成 / 未完成</span>
          <strong>{metrics.completedCount} / {metrics.unfinishedCount}</strong>
          <small>共 {metrics.taskCount} 条记录</small>
        </div>
        <div className={metrics.distractionMin > 0 ? "warning" : ""}>
          <span>分心时间</span>
          <strong>{metrics.distractionMin}<i> 分</i></strong>
          <small>已从有效投入扣除</small>
        </div>
        <div className={metrics.maintenanceOverCap ? "warning" : ""}>
          <span>系统维护</span>
          <strong>{metrics.maintenanceMin}<i> 分</i></strong>
          <small>上限 {MAINTENANCE_DAILY_CAP_MIN} 分</small>
        </div>
        <div>
          <span>投入质量评分</span>
          <strong>{metrics.score}</strong>
          <small>满分 100</small>
        </div>
      </section>

      {metrics.maintenanceOverCap && (
        <p className="effort-banner warn">
          继续优化系统正在挤占主线任务，请停止维护并返回主线。今日维护已达 {metrics.maintenanceMin} 分钟，不再发放积分。
        </p>
      )}

      <div className="effort-grid">
        <section className="effort-panel">
          <div className="effort-panel-heading">
            <div>
              <span>主线优先</span>
              <h2>今日主线任务（1-3 个）</h2>
            </div>
            <label className="effort-checkbox">
              <input
                type="checkbox"
                checked={plan?.planned ?? true}
                onChange={(e) => setPlannedDay(dateKey, e.target.checked)}
              />
              计划执行日
            </label>
          </div>

          {plan && plan.items.length > 0 ? (
            <ul className="effort-plan-list">
              {plan.items.map((item, index) => (
                <li key={item.id} className={item.doneAt ? "done" : ""}>
                  <button
                    className="effort-plan-check"
                    onClick={() => markPlanItemDone(dateKey, item.id)}
                    aria-label={item.doneAt ? "取消完成" : "标记完成"}
                  >
                    {item.doneAt ? "✓" : index + 1}
                  </button>
                  <div>
                    <strong>{item.title}</strong>
                    <small>{CATEGORY_LABELS[item.category]} · {item.standard}</small>
                  </div>
                  <button className="effort-plan-drop" onClick={() => drop(item.id)}>移除</button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="effort-hint">还没有设置今日主线。设置后才能解锁娱乐时间。</p>
          )}

          {canAdd && (
            <div className="effort-plan-form">
              <div className="effort-chips">
                {PLAN_CATEGORIES.map((key) => (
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
              <input
                type="text"
                value={title}
                placeholder="主线任务，例如：完成登录接口测试"
                onChange={(e) => setTitle(e.target.value)}
              />
              <input
                type="text"
                value={standard}
                placeholder="最低完成标准"
                onChange={(e) => setStandard(e.target.value)}
              />
              <button className="effort-primary" onClick={submitPlanItem}>添加主线任务</button>
            </div>
          )}
        </section>

        <section className="effort-panel">
          <div className="effort-panel-heading">
            <div>
              <span>娱乐解锁</span>
              <h2>{unlocked ? "已解锁" : "未解锁"}</h2>
            </div>
          </div>
          <div className="effort-chips">
            {UNLOCK_ORDER.map((rule) => (
              <button
                key={rule}
                type="button"
                className={plan?.unlockRule === rule ? "active" : ""}
                onClick={() => setUnlockRule(dateKey, rule)}
              >
                {UNLOCK_RULE_LABELS[rule]}
              </button>
            ))}
          </div>
          <p className="effort-hint">
            {unlocked
              ? "最低主线已达成，可以在奖励页兑换娱乐时间。"
              : `当前解锁条件：${plan ? UNLOCK_RULE_LABELS[plan.unlockRule] : "先设置今日主线"}。达成前游戏奖励不可领取。`}
          </p>
          <div className="effort-unlock-progress">
            <div><span>主线有效投入</span><strong>{metrics.mainEffectiveMin} / {MIN_DAILY_EFFECTIVE_MIN} 分</strong></div>
            <div><span>主线任务完成</span><strong>{plan?.items.filter((i) => i.doneAt).length ?? 0} / {plan?.items.length ?? 0}</strong></div>
          </div>
        </section>

        <section className="effort-panel">
          <div className="effort-panel-heading">
            <div>
              <span>今日结束</span>
              <h2>客观总结</h2>
            </div>
          </div>
          <p className="effort-summary">{dailySummary(metrics, weekStats, plan)}</p>
          {metrics.topOutput && (
            <p className="effort-hint">今日最重要产出：{metrics.topOutput}</p>
          )}
          <div className="effort-field">
            <label>明天最重要的一个任务</label>
            <input
              type="text"
              value={tomorrow}
              onChange={(e) => setTomorrow(e.target.value)}
              onBlur={() => setTomorrowTop(dateKey, tomorrow.trim())}
            />
          </div>
        </section>
      </div>
    </>
  );
}
