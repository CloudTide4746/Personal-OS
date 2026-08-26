import {
  CATEGORY_LABELS,
  DISTRACTION_LABELS,
  MIN_DAILY_EFFECTIVE_MIN,
  stabilityLabel,
  type RangeStats,
} from "../../lib/effort";

interface Props {
  week: RangeStats;
  month: RangeStats;
}

export function EffortStats({ week, month }: Props) {
  const maxEffective = Math.max(15, ...month.days.map((d) => d.mainEffectiveMin));
  const maxActual = Math.max(15, ...month.days.map((d) => d.mainActualMin));
  const stability = stabilityLabel(month.stabilityRate);
  const categoryTotal = month.categoryMix.reduce((s, c) => s + c.min, 0);

  return (
    <>
      <section className="effort-panel">
        <div className="effort-panel-heading">
          <div>
            <span>七日数据</span>
            <h2>近 7 天执行情况</h2>
          </div>
        </div>
        <div className="effort-kpis inner">
          <div><span>有效投入总时长</span><strong>{week.effectiveTotalMin}<i> 分</i></strong></div>
          <div><span>平均每日有效投入</span><strong>{week.effectiveAvgMin}<i> 分</i></strong></div>
          <div><span>任务完成率</span><strong>{Math.round(week.completionRate * 100)}<i>%</i></strong></div>
          <div><span>深度工作次数</span><strong>{week.deepSessions}</strong></div>
          <div><span>系统维护占比</span><strong>{Math.round(week.maintenanceRatio * 100)}<i>%</i></strong></div>
          <div><span>最长连续稳定天数</span><strong>{week.longestStableStreak}<i> 天</i></strong></div>
        </div>
      </section>

      <section className="effort-panel">
        <div className="effort-panel-heading">
          <div>
            <span>三十日趋势</span>
            <h2>实际投入与有效投入的差距</h2>
          </div>
          <small>单位：分钟</small>
        </div>
        <div className="effort-bars" role="img" aria-label="近 30 天投入趋势">
          {month.days.map((day) => (
            <div className="effort-bar-column" key={day.dateKey}>
              <div className="effort-bar-track">
                <span
                  className="actual"
                  style={{ height: `${(day.mainActualMin / maxActual) * 100}%` }}
                  title={`实际 ${day.mainActualMin} 分`}
                />
                <span
                  className="effective"
                  style={{ height: `${(day.mainEffectiveMin / maxEffective) * 100}%` }}
                  title={`有效 ${day.mainEffectiveMin} 分`}
                />
              </div>
              <small>{day.dateKey.slice(5).replace("-", "/")}</small>
            </div>
          ))}
        </div>
        <div className="effort-legend">
          <span><i className="actual" />实际投入</span>
          <span><i className="effective" />有效投入</span>
        </div>
      </section>

      <div className="effort-grid">
        <section className="effort-panel">
          <div className="effort-panel-heading">
            <div>
              <span>稳定率</span>
              <h2>{Math.round(month.stabilityRate * 100)}% · {stability.label}</h2>
            </div>
          </div>
          <p className="effort-hint">
            过去 30 天计划执行 {month.plannedDays} 天，实际完成主线最低任务 {month.achievedDays} 天。
            单日爆发不能掩盖多天没有行动。
          </p>
          <div className="effort-unlock-progress">
            <div><span>最低标准</span><strong>{MIN_DAILY_EFFECTIVE_MIN} 分主线有效投入</strong></div>
            <div><span>最长连续稳定</span><strong>{month.longestStableStreak} 天</strong></div>
          </div>
        </section>

        <section className="effort-panel">
          <div className="effort-panel-heading">
            <div>
              <span>时间去向</span>
              <h2>分类投入占比</h2>
            </div>
          </div>
          {month.categoryMix.length ? (
            <ul className="effort-mix">
              {month.categoryMix.map((item) => (
                <li key={item.category}>
                  <span>{CATEGORY_LABELS[item.category]}</span>
                  <div><i style={{ width: `${(item.min / Math.max(1, categoryTotal)) * 100}%` }} /></div>
                  <strong>{item.min} 分</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="effort-hint">还没有已完成的计时记录。</p>
          )}
        </section>

        <section className="effort-panel">
          <div className="effort-panel-heading">
            <div>
              <span>损耗来源</span>
              <h2>分心类型统计</h2>
            </div>
          </div>
          {month.distractionMix.length ? (
            <ul className="effort-mix">
              {month.distractionMix.map((item) => (
                <li key={item.type}>
                  <span>{DISTRACTION_LABELS[item.type]}</span>
                  <div>
                    <i
                      className="warn"
                      style={{ width: `${(item.min / Math.max(1, month.distractionMix[0].min)) * 100}%` }}
                    />
                  </div>
                  <strong>{item.min} 分</strong>
                </li>
              ))}
            </ul>
          ) : (
            <p className="effort-hint">近 30 天没有记录分心。</p>
          )}
        </section>
      </div>
    </>
  );
}
