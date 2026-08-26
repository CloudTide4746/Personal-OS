import { useMemo, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";
import { AppIcon } from "../components/ui/AppIcon";
import { useRpgData } from "../hooks/useDB";
import {
  ATTRIBUTE_META,
  formatXp,
  getActiveDays,
  getAttributeTotals,
  getCurrentStreak,
  getLastSevenDays,
  hasAllAttributes,
  roundXp,
} from "../lib/rpg";
import { RPG_ATTRIBUTES } from "../types/rpg";

export default function PersonalPanel() {
  const navigate = useNavigate();
  const data = useRpgData();

  const stats = useMemo(() => {
    const records = data?.records ?? [];
    const totals = getAttributeTotals(data?.profile, records);
    const totalXp = roundXp(Object.values(totals).reduce((sum, value) => sum + value, 0));
    const rankedAttributes = [...RPG_ATTRIBUTES].sort((a, b) => totals[b] - totals[a]);
    const week = getLastSevenDays(records);
    const weekXp = roundXp(week.reduce((sum, day) => sum + day.xp, 0));
    const weekActions = week.reduce((sum, day) => sum + day.count, 0);
    return {
      records,
      totals,
      totalXp,
      level: Math.floor(totalXp / 100) + 1,
      activeDays: getActiveDays(records),
      streak: getCurrentStreak(records),
      rankedAttributes,
      week,
      weekXp,
      weekActions,
      maxWeekXp: Math.max(0.1, ...week.map((day) => day.xp)),
    };
  }, [data]);

  if (data === undefined) return <div className="rpg-loading">正在载入个人面板…</div>;
  if (!data.profile) {
    return (
      <div className="profile-empty-page">
        <span>NO CHARACTER FOUND</span>
        <h1>先创建角色，再查看个人面板。</h1>
        <button className="rpg-primary-button" onClick={() => navigate("/")}>返回首页初始化</button>
      </div>
    );
  }

  const maxAttribute = Math.max(0.1, ...Object.values(stats.totals));
  const topAttribute = ATTRIBUTE_META[stats.rankedAttributes[0]];
  const achievements = [
    { name: "现实启动", description: "记录第一条现实成果", unlocked: stats.records.length >= 1, target: "1 条记录" },
    { name: "稳定输出", description: "累计完成十次行动", unlocked: stats.records.length >= 10, target: "10 条记录" },
    { name: "连续在线", description: "连续行动达到七天", unlocked: stats.streak >= 7, target: "连续 7 天" },
    { name: "六边形成", description: "六项属性都获得过经验", unlocked: hasAllAttributes(stats.records), target: "点亮 6 属性" },
    { name: "首次升级", description: "累计获得一百经验", unlocked: stats.totalXp >= 100, target: "100 XP" },
  ];
  const unlockedCount = achievements.filter((item) => item.unlocked).length;

  return (
    <div className="profile-page animate-fade-in">
      <header className="profile-page-header">
        <div>
          <span className="rpg-kicker">PLAYER ARCHIVE · LOCAL DATA</span>
          <h1>个人面板</h1>
        </div>
        <div className="profile-page-actions">
          <button onClick={() => navigate("/")}><AppIcon name="home" />返回首页</button>
          <button onClick={() => navigate("/?edit=profile")}><AppIcon name="user" />编辑资料</button>
        </div>
      </header>

      <section className="profile-passport">
        <div className="profile-passport-id">
          <div className="profile-monogram">{data.profile.name.slice(0, 1).toUpperCase()}</div>
          <div>
            <span>CHARACTER / 001</span>
            <h2>{data.profile.name}</h2>
            <p>{data.profile.career}</p>
          </div>
        </div>
        <div className="profile-level-seal">
          <span>当前等级</span>
          <strong>LV.{String(stats.level).padStart(2, "0")}</strong>
          <small>{data.profile.age} 岁 · 现实世界服</small>
        </div>
        <p className="profile-passport-quote">“不要证明你计划成为谁，记录你已经做成了什么。”</p>
      </section>

      <section className="profile-metrics" aria-label="角色统计">
        <div><span>累计经验</span><strong>{formatXp(stats.totalXp)}</strong><small>XP</small></div>
        <div><span>现实行动</span><strong>{stats.records.length}</strong><small>次</small></div>
        <div><span>行动天数</span><strong>{stats.activeDays}</strong><small>天</small></div>
        <div className={stats.streak > 0 ? "is-active" : ""}><span>当前连续</span><strong>{stats.streak}</strong><small>天</small></div>
      </section>

      <div className="profile-content-grid">
        <main>
          <section className="profile-section profile-week-section">
            <div className="profile-section-title">
              <div><span>7 DAY SIGNAL</span><h2>近七日行动轨迹</h2></div>
              <p>{stats.weekActions} 次行动 · +{formatXp(stats.weekXp)} XP</p>
            </div>
            <div className="profile-week-chart">
              {stats.week.map((day) => (
                <div className="profile-chart-day" key={day.key}>
                  <span>{day.xp > 0 ? `+${formatXp(day.xp)}` : ""}</span>
                  <div className="profile-chart-track">
                    <i style={{ transform: `scaleY(${day.xp / stats.maxWeekXp})` }} />
                    {day.count > 0 && <b>{day.count}</b>}
                  </div>
                  <small>{day.label}</small>
                </div>
              ))}
            </div>
          </section>

          <section className="profile-section">
            <div className="profile-section-title">
              <div><span>ATTRIBUTE MAP</span><h2>成长分布</h2></div>
              <p>当前主属性：{stats.totalXp > 0 ? topAttribute.label : "尚未形成"}</p>
            </div>
            <div className="profile-attribute-map">
              {stats.rankedAttributes.map((attribute, index) => {
                const meta = ATTRIBUTE_META[attribute];
                const value = stats.totals[attribute];
                return (
                  <div className="profile-attribute-row" key={attribute} style={{ "--profile-attribute": meta.color } as CSSProperties}>
                    <span>{String(index + 1).padStart(2, "0")}</span>
                    <div className="profile-attribute-label"><strong>{meta.label}</strong><small>{meta.english}</small></div>
                    <div className="profile-attribute-track"><i style={{ transform: `scaleX(${value / maxAttribute})` }} /></div>
                    <b>{formatXp(value)}</b>
                  </div>
                );
              })}
            </div>
          </section>
        </main>

        <aside>
          <section className="profile-section profile-achievements">
            <div className="profile-section-title">
              <div><span>MILESTONES</span><h2>阶段成就</h2></div>
              <p>{unlockedCount} / {achievements.length}</p>
            </div>
            <div className="profile-achievement-list">
              {achievements.map((achievement, index) => (
                <div className={achievement.unlocked ? "unlocked" : "locked"} key={achievement.name}>
                  <span>{achievement.unlocked ? "✓" : String(index + 1).padStart(2, "0")}</span>
                  <div><strong>{achievement.name}</strong><small>{achievement.unlocked ? achievement.description : achievement.target}</small></div>
                </div>
              ))}
            </div>
          </section>

          <section className="profile-section profile-insight">
            <span>FIELD NOTES</span>
            <h2>本周观察</h2>
            {stats.weekActions > 0 ? (
              <>
                <p>过去七天留下了 <strong>{stats.weekActions}</strong> 条现实记录，累计获得 <strong>{formatXp(stats.weekXp)} XP</strong>。</p>
                <p>当前经验最高的是<strong>{topAttribute.label}</strong>。继续行动，成长画像会越来越清晰。</p>
              </>
            ) : (
              <p>这周还没有行动记录。面板不会催促你，它只等待真实结果出现。</p>
            )}
            <button onClick={() => navigate("/")}><AppIcon name="plus" />记录一次现实行动</button>
          </section>
        </aside>
      </div>
    </div>
  );
}
