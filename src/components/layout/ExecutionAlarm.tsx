import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type ReminderMode = "full" | "banner" | "note";

interface ReminderConfig {
  quote: string;
  note: string;
  intervalMinutes: number;
  enabled: boolean;
}

const CONFIG_KEY = "golden-reminder:config";
const LAST_SHOWN_KEY = "golden-reminder:last-shown";
const SHOW_COUNT_KEY = "golden-reminder:show-count";

const DEFAULT_CONFIG: ReminderConfig = {
  quote: "摆脱即时奖励驱动，重建长期执行能力。",
  note: "以现实结果检验认知，通过持续产出实现能力复利。",
  intervalMinutes: 25,
  enabled: true,
};

const intervals = [5, 15, 25, 45, 60, 120];

function loadConfig(): ReminderConfig {
  try {
    const stored = JSON.parse(localStorage.getItem(CONFIG_KEY) || "null") as Partial<ReminderConfig> | null;
    return stored ? { ...DEFAULT_CONFIG, ...stored } : DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M5 12h13M13 6l6 6-6 6" />
    </svg>
  );
}

export function ExecutionAlarm() {
  const [config, setConfig] = useState<ReminderConfig>(loadConfig);
  const [draft, setDraft] = useState<ReminderConfig>(loadConfig);
  const [mode, setMode] = useState<ReminderMode | null>(null);
  const [previewConfig, setPreviewConfig] = useState<ReminderConfig | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [saved, setSaved] = useState(false);
  const quoteRef = useRef<HTMLTextAreaElement>(null);

  const intervalMs = useMemo(() => config.intervalMinutes * 60 * 1000, [config.intervalMinutes]);

  const displayedConfig = previewConfig || config;

  const showReminder = useCallback((forcedMode?: ReminderMode, preview?: ReminderConfig) => {
    const count = Number(localStorage.getItem(SHOW_COUNT_KEY) || 0) + 1;
    const nextMode: ReminderMode = forcedMode || (count % 3 === 0 ? "full" : count % 3 === 1 ? "banner" : "note");
    localStorage.setItem(SHOW_COUNT_KEY, String(count));
    localStorage.setItem(LAST_SHOWN_KEY, String(Date.now()));
    setPreviewConfig(preview || null);
    setSecondsLeft(4);
    setMode(nextMode);
  }, []);

  useEffect(() => {
    if (!config.enabled) return;
    const lastShown = Number(localStorage.getItem(LAST_SHOWN_KEY) || 0);
    const elapsed = Date.now() - lastShown;
    const delay = lastShown === 0 ? 1300 : Math.max(800, intervalMs - elapsed);
    const initialTimer = window.setTimeout(() => showReminder(), delay);
    const intervalTimer = window.setInterval(() => showReminder(), intervalMs);

    const onVisibilityChange = () => {
      const last = Number(localStorage.getItem(LAST_SHOWN_KEY) || 0);
      if (!document.hidden && Date.now() - last >= intervalMs) showReminder();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalTimer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [config.enabled, intervalMs, showReminder]);

  useEffect(() => {
    if (mode !== "full" || secondsLeft <= 0) return;
    const timer = window.setTimeout(() => setSecondsLeft((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [mode, secondsLeft]);

  useEffect(() => {
    if (!mode || mode === "full") return;
    const timer = window.setTimeout(() => setMode(null), mode === "banner" ? 9000 : 12000);
    return () => window.clearTimeout(timer);
  }, [mode]);

  const openSettings = () => {
    setDraft(config);
    setSaved(false);
    setSettingsOpen(true);
  };

  const saveSettings = () => {
    if (!draft.quote.trim()) {
      quoteRef.current?.focus();
      return;
    }
    const next = { ...draft, quote: draft.quote.trim(), note: draft.note.trim() };
    localStorage.setItem(CONFIG_KEY, JSON.stringify(next));
    setConfig(next);
    setDraft(next);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };

  return (
    <>
      <button className="execution-alarm-trigger" onClick={openSettings} type="button">
        <span aria-hidden="true" />
        金句提醒
      </button>

      {mode === "banner" && (
        <aside className="quote-reminder-banner" role="status">
          <span className="quote-reminder-label">现在，记住</span>
          <p>{displayedConfig.quote}</p>
          <button type="button" onClick={() => { setMode(null); setPreviewConfig(null); }} aria-label="关闭提醒">×</button>
        </aside>
      )}

      {mode === "note" && (
        <aside className="quote-reminder-note" role="status">
          <div className="quote-reminder-note-top">
            <span>给现在的我</span>
            <button type="button" onClick={() => { setMode(null); setPreviewConfig(null); }} aria-label="关闭提醒">×</button>
          </div>
          <p>{displayedConfig.quote}</p>
          {displayedConfig.note && <small>{displayedConfig.note}</small>}
        </aside>
      )}

      {mode === "full" && (
        <section className="execution-alarm quote-reminder-full" role="dialog" aria-modal="true" aria-labelledby="reminder-title">
          <div className="execution-alarm-grid" aria-hidden="true" />
          <header className="execution-alarm-header">
            <div className="execution-alarm-status">
              <span>PERSONAL REMINDER</span>
              <span className="execution-alarm-live">请停一下</span>
            </div>
            <div className="execution-alarm-counter">READ · REMEMBER · ACT</div>
          </header>
          <main className="quote-reminder-full-body">
            <span className="quote-reminder-full-mark" aria-hidden="true">“</span>
            <h1 id="reminder-title">{displayedConfig.quote}</h1>
            {displayedConfig.note && <p>{displayedConfig.note}</p>}
            <div className="quote-reminder-rule" />
            <strong>别让它只是一句话。带着它去做下一件事。</strong>
          </main>
          <footer className="execution-alarm-footer">
            <button type="button" className="quote-reminder-edit-link" onClick={() => { setMode(null); openSettings(); }}>
              编辑这句话
            </button>
            <button type="button" disabled={secondsLeft > 0} onClick={() => setMode(null)}>
              {secondsLeft > 0 ? `请再读 ${secondsLeft} 秒` : "记住了，去行动"}
            </button>
          </footer>
        </section>
      )}

      {settingsOpen && (
        <section className="quote-reminder-settings" role="dialog" aria-modal="true" aria-labelledby="quote-settings-title">
          <div className="quote-reminder-settings-head">
            <div>
              <span>PERSONAL SIGNAL / 个人信号</span>
              <h2 id="quote-settings-title">编辑你的金句提醒</h2>
            </div>
            <button type="button" onClick={() => setSettingsOpen(false)} aria-label="关闭设置">×</button>
          </div>

          <div className="quote-reminder-settings-body">
            <div className="quote-reminder-editor">
              <label htmlFor="reminder-quote">你最需要反复听见的一句话</label>
              <textarea
                ref={quoteRef}
                id="reminder-quote"
                value={draft.quote}
                maxLength={100}
                onChange={(event) => setDraft({ ...draft, quote: event.target.value })}
                placeholder="写下你的金句……"
              />
              <div className="quote-reminder-field-meta">
                <span>短、准、能改变下一步行动。</span>
                <span>{draft.quote.length}/100</span>
              </div>

              <label htmlFor="reminder-note">补充说明 <em>可选</em></label>
              <textarea
                id="reminder-note"
                className="quote-reminder-note-input"
                value={draft.note}
                maxLength={160}
                onChange={(event) => setDraft({ ...draft, note: event.target.value })}
                placeholder="为什么这句话对你重要？"
              />

              <fieldset>
                <legend>提醒频率</legend>
                <div className="quote-reminder-frequency">
                  {intervals.map((minutes) => (
                    <button
                      key={minutes}
                      type="button"
                      className={draft.intervalMinutes === minutes ? "is-active" : ""}
                      onClick={() => setDraft({ ...draft, intervalMinutes: minutes })}
                    >
                      {minutes < 60 ? `${minutes} 分钟` : `${minutes / 60} 小时`}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="quote-reminder-switch">
                <input
                  type="checkbox"
                  checked={draft.enabled}
                  onChange={(event) => setDraft({ ...draft, enabled: event.target.checked })}
                />
                <span aria-hidden="true" />
                <b>自动提醒</b>
                <small>{draft.enabled ? "在使用工作台时持续出现" : "暂停自动弹出，仍可手动预览"}</small>
              </label>
            </div>

            <aside className="quote-reminder-preview">
              <span>实时预览</span>
              <blockquote>{draft.quote || "你的金句会出现在这里"}</blockquote>
              {draft.note && <p>{draft.note}</p>}
              <div className="quote-reminder-preview-actions">
                <button type="button" onClick={() => { setSettingsOpen(false); showReminder("full", draft); }}>全屏</button>
                <button type="button" onClick={() => { setSettingsOpen(false); showReminder("banner", draft); }}>横幅</button>
                <button type="button" onClick={() => { setSettingsOpen(false); showReminder("note", draft); }}>便签</button>
              </div>
            </aside>
          </div>

          <footer className="quote-reminder-settings-footer">
            <p>提醒会在三种位置轮换出现，降低视觉疲劳。</p>
            <button type="button" onClick={saveSettings}>
              {saved ? "已保存" : "保存提醒"}
              <ArrowIcon />
            </button>
          </footer>
        </section>
      )}
    </>
  );
}
