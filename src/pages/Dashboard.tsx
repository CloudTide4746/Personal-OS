import { useMemo, useState, type CSSProperties, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { db } from "../lib/db";
import { useRpgData } from "../hooks/useDB";
import { AppIcon, type AppIconName } from "../components/ui/AppIcon";
import { RPG_ATTRIBUTES, type RpgAttribute, type RpgProfile } from "../types/rpg";
import { ATTRIBUTE_META, emptyRpgXp, formatXp, getAttributeTotals, roundXp } from "../lib/rpg";

const QUICK_TOOLS: { label: string; detail: string; path: string; icon: AppIconName }[] = [
  { label: "成长工作台", detail: "整理想法，重新启动", path: "/growth/cbt", icon: "blocks" },
  { label: "有效投入", detail: "专注计时与产出", path: "/effort", icon: "clock" },
  { label: "反刍拦截", detail: "从念头切回行动", path: "/rumination", icon: "spark" },
];

function ProfileForm({ profile, onDone }: { profile?: RpgProfile; onDone: () => void }) {
  const [name, setName] = useState(profile?.name ?? "CloudTide");
  const [age, setAge] = useState(profile?.age ?? 19);
  const [career, setCareer] = useState(profile?.career ?? "AI 时代工程师（成长中）");
  const [initialXp, setInitialXp] = useState<Record<RpgAttribute, number>>(profile?.initialXp ?? emptyRpgXp());

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim() || !career.trim()) return;
    const now = new Date();
    await db.rpgProfiles.put({
      id: "player",
      name: name.trim(),
      age: Math.max(1, age || 1),
      career: career.trim(),
      initialXp,
      createdAt: profile?.createdAt ?? now,
      updatedAt: now,
    });
    onDone();
  };

  return (
    <section className="rpg-setup animate-fade-in">
      <div className="rpg-setup-intro">
        <span className="rpg-kicker">CHARACTER SETUP</span>
        <h1>{profile ? "编辑角色档案" : "创建你的现实角色"}</h1>
        <p>这里只定义起点。之后的等级，由现实行动一点点写出来。</p>
        <div className="rpg-setup-rule" aria-hidden="true"><span /><i /><span /></div>
      </div>

      <form className="rpg-setup-form" onSubmit={save}>
        <label>
          <span>角色名</span>
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={30} />
        </label>
        <div className="rpg-form-row">
          <label>
            <span>年龄</span>
            <input type="number" min="1" max="120" value={age} onChange={(event) => setAge(Number(event.target.value))} />
          </label>
          <label>
            <span>职业</span>
            <input value={career} onChange={(event) => setCareer(event.target.value)} maxLength={50} />
          </label>
        </div>

        <fieldset>
          <legend>初始属性 XP <small>不确定就保持 0</small></legend>
          <div className="rpg-initial-grid">
            {RPG_ATTRIBUTES.map((attribute) => (
              <label key={attribute}>
                <span>{ATTRIBUTE_META[attribute].label}</span>
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={initialXp[attribute]}
                  onChange={(event) => setInitialXp({ ...initialXp, [attribute]: Math.max(0, Number(event.target.value) || 0) })}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <div className="rpg-setup-actions">
          {profile && <button type="button" className="rpg-text-button" onClick={onDone}>取消</button>}
          <button type="submit" className="rpg-primary-button">{profile ? "保存资料" : "进入现实世界"}<AppIcon name="chevron" /></button>
        </div>
      </form>
    </section>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const data = useRpgData();
  const [title, setTitle] = useState("");
  const [attribute, setAttribute] = useState<RpgAttribute>("intelligence");
  const [xp, setXp] = useState(0.1);
  const [saving, setSaving] = useState(false);

  const totals = useMemo(() => getAttributeTotals(data?.profile, data?.records), [data]);

  const totalXp = roundXp(Object.values(totals).reduce((sum, value) => sum + value, 0));
  const level = Math.floor(totalXp / 100) + 1;
  const levelProgress = totalXp % 100;
  const todayKey = new Date().toDateString();
  const todayRecords = (data?.records ?? []).filter((record) => new Date(record.createdAt).toDateString() === todayKey);
  const todayXp = roundXp(todayRecords.reduce((sum, record) => sum + record.xp, 0));

  const addRecord = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || xp <= 0 || saving) return;
    setSaving(true);
    await db.rpgRecords.add({ title: title.trim(), attribute, xp: roundXp(xp), createdAt: new Date() });
    setTitle("");
    setXp(0.1);
    setSaving(false);
  };

  const deleteRecord = async (id?: number) => {
    if (id === undefined || !window.confirm("删除这条成果记录并扣回对应 XP？")) return;
    await db.rpgRecords.delete(id);
  };

  if (data === undefined) return <div className="rpg-loading">正在载入角色数据…</div>;
  if (!data.profile || searchParams.get("edit") === "profile") return <ProfileForm profile={data.profile} onDone={() => setSearchParams({})} />;

  return (
    <div className="rpg-page animate-fade-in">
      <header className="rpg-header">
        <div>
          <span className="rpg-kicker">EARTH ONLINE · REALITY SERVER</span>
          <h1>角色面板</h1>
        </div>
        <div className="rpg-header-actions">
          <button className="rpg-profile-edit" onClick={() => navigate("/profile")}>个人面板</button>
          <button className="rpg-profile-edit" onClick={() => setSearchParams({ edit: "profile" })}>编辑角色资料</button>
        </div>
      </header>

      <section className="rpg-hero">
        <div className="rpg-identity">
          <div className="rpg-avatar" aria-hidden="true">{data.profile.name.slice(0, 1).toUpperCase()}</div>
          <div className="rpg-identity-copy">
            <span>PLAYER 01</span>
            <h2>{data.profile.name}</h2>
            <p>{data.profile.age} 岁 · {data.profile.career}</p>
          </div>
        </div>

        <div className="rpg-level-block">
          <div className="rpg-level-number"><small>LEVEL</small><strong>{String(level).padStart(2, "0")}</strong></div>
          <div className="rpg-level-track">
            <div><span>距离下一等级</span><b>{formatXp(levelProgress)} / 100 XP</b></div>
            <div className="rpg-progress"><i style={{ transform: `scaleX(${levelProgress / 100})` }} /></div>
            <p>现实反馈是唯一经验来源</p>
          </div>
        </div>

        <div className="rpg-today-score">
          <span>今日获得</span>
          <strong>+{formatXp(todayXp)}</strong>
          <small>XP · {todayRecords.length} 条成果</small>
        </div>
      </section>

      <div className="rpg-main-grid">
        <main>
          <section className="rpg-section">
            <div className="rpg-section-heading">
              <div><span>CORE STATS</span><h2>六项核心属性</h2></div>
              <p>总经验 {formatXp(totalXp)} XP</p>
            </div>
            <div className="rpg-attributes">
              {RPG_ATTRIBUTES.map((key) => {
                const meta = ATTRIBUTE_META[key];
                const value = totals[key];
                return (
                  <article className="rpg-attribute" key={key} style={{ "--attr-color": meta.color, "--attr-soft": meta.soft } as CSSProperties}>
                    <div className="rpg-attribute-mark">{meta.mark}</div>
                    <div className="rpg-attribute-copy"><span>{meta.english}</span><h3>{meta.label}</h3></div>
                    <strong>{formatXp(value)}<small> XP</small></strong>
                    <div className="rpg-attribute-line"><i style={{ transform: `scaleX(${(value % 100) / 100})` }} /></div>
                  </article>
                );
              })}
            </div>
          </section>

          <section className="rpg-section rpg-records-section">
            <div className="rpg-section-heading">
              <div><span>ACTIVITY LOG</span><h2>最近成果</h2></div>
            </div>
            {data.records.length ? (
              <div className="rpg-record-list">
                {data.records.slice(0, 12).map((record) => {
                  const meta = ATTRIBUTE_META[record.attribute];
                  return (
                    <div className="rpg-record" key={record.id}>
                      <span className="rpg-record-dot" style={{ background: meta.color }} />
                      <div><strong>{record.title}</strong><span>{meta.label} · {new Intl.DateTimeFormat("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(record.createdAt))}</span></div>
                      <b>+{formatXp(record.xp)} XP</b>
                      <button onClick={() => deleteRecord(record.id)} aria-label={`删除 ${record.title}`}>删除</button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rpg-empty"><span>第一条经验仍在现实世界里等你。</span><p>完成一件真实的事，然后在右侧记下来。</p></div>
            )}
          </section>
        </main>

        <aside className="rpg-side">
          <form className="rpg-log-form" onSubmit={addRecord}>
            <span className="rpg-kicker">QUICK LOG</span>
            <h2>记录现实成果</h2>
            <label>
              <span>做了什么</span>
              <input autoComplete="off" placeholder="例如：完成上肢训练 45 分钟" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={80} />
            </label>
            <label>
              <span>核心属性</span>
              <select value={attribute} onChange={(event) => setAttribute(event.target.value as RpgAttribute)}>
                {RPG_ATTRIBUTES.map((key) => <option key={key} value={key}>{ATTRIBUTE_META[key].label}</option>)}
              </select>
            </label>
            <label>
              <span>获得 XP</span>
              <input type="number" min="0.1" step="0.1" max="9999" value={xp} onChange={(event) => setXp(Number(event.target.value))} />
            </label>
            <button className="rpg-primary-button" type="submit" disabled={!title.trim() || xp <= 0 || saving}><AppIcon name="plus" />{saving ? "正在记录" : "记入经验"}</button>
            <p className="rpg-form-note">只记录已经发生的行动。</p>
          </form>

          <section className="rpg-tools">
            <div className="rpg-tools-title"><span>TOOLS</span><h2>辅助工具</h2></div>
            {QUICK_TOOLS.map((tool) => (
              <button key={tool.path} onClick={() => navigate(tool.path)}>
                <AppIcon name={tool.icon} />
                <span><strong>{tool.label}</strong><small>{tool.detail}</small></span>
                <AppIcon name="chevron" />
              </button>
            ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
