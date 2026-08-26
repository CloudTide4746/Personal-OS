import { useState } from "react";
import {
  CATEGORY_LABELS,
  DISTRACTION_LABELS,
  LONG_RUN_CHECK_SEC,
  formatDuration,
} from "../../lib/effort";
import { livePausedSec, totalSecOf, type LiveSession } from "../../lib/effort-session";
import type { DistractionType, InterruptionAnswer } from "../../types/effort";

const DISTRACTION_ORDER: DistractionType[] = [
  "short_video", "game", "chat", "browsing", "system_opt", "zoning_out", "unrelated_task",
];

interface Props {
  session: LiveSession;
  now: number;
  onTogglePause: () => void;
  onDistraction: (input: { type: DistractionType; minutes: number; returned: boolean }) => void;
  onAnswer: (answer: InterruptionAnswer) => void;
  onFinish: (mode: "early" | "abandon") => void;
}

export function EffortTimer({
  session, now, onTogglePause, onDistraction, onAnswer, onFinish,
}: Props) {
  const [showDistraction, setShowDistraction] = useState(false);
  const [dType, setDType] = useState<DistractionType>("short_video");
  const [dMin, setDMin] = useState("5");
  const [dReturned, setDReturned] = useState(true);

  const totalSec = totalSecOf(session, now);
  const pausedSec = livePausedSec(session, now);
  const distractionSec = session.distractions.reduce((s, d) => s + d.minutes * 60, 0);
  const awaySec = session.interruptions.reduce((s, i) => s + i.deductedSec, 0);
  const investedSec = Math.max(0, totalSec - pausedSec - distractionSec - awaySec);
  const overrun = totalSec > session.plannedMinutes * 60 * 2;
  const longRunDue = session.longRunChecks > 0 && totalSec >= LONG_RUN_CHECK_SEC;

  const submitDistraction = () => {
    const minutes = Number(dMin);
    if (!minutes || minutes <= 0) return;
    onDistraction({ type: dType, minutes, returned: dReturned });
    setShowDistraction(false);
    setDMin("5");
    setDReturned(true);
  };

  return (
    <section className="effort-panel effort-running">
      <div className="effort-running-head">
        <span className="effort-tag">{CATEGORY_LABELS[session.category]}</span>
        <h2>{session.title}</h2>
        <p>完成标准：{session.standard}</p>
      </div>

      <div className="effort-clock">
        <strong>{formatDuration(investedSec)}</strong>
        <span>已投入时间 · 预计 {session.plannedMinutes} 分钟</span>
      </div>

      <div className="effort-clock-detail">
        <div><span>总计时</span><strong>{formatDuration(totalSec)}</strong></div>
        <div><span>暂停</span><strong>{formatDuration(pausedSec)}</strong></div>
        <div><span>分心</span><strong>{formatDuration(distractionSec)}</strong></div>
        <div><span>离开</span><strong>{formatDuration(awaySec)}</strong></div>
      </div>

      {session.pending && (
        <div className="effort-check">
          <strong>
            {session.pending.kind === "blur"
              ? `页面失去焦点 ${Math.round(session.pending.durationSec / 60)} 分钟`
              : `${Math.round(session.pending.durationSec / 60)} 分钟没有任何操作`}
          </strong>
          <p>这段时间你在做什么？失焦不等于没工作，请如实选择。</p>
          <div className="effort-check-actions">
            <button onClick={() => onAnswer("working")}>一直在继续工作</button>
            <button onClick={() => onAnswer("partial")}>部分时间在工作</button>
            <button onClick={() => onAnswer("away")}>离开了任务</button>
          </div>
        </div>
      )}

      {longRunDue && !session.pending && (
        <div className="effort-check">
          <strong>连续计时已超过 {Math.floor(totalSec / 3600)} 小时</strong>
          <p>不鼓励为了数据疲劳硬撑。确认继续，或先暂停休息。</p>
          <div className="effort-check-actions">
            <button onClick={onTogglePause}>先暂停</button>
            <button onClick={() => onFinish("early")}>结束并复盘</button>
          </div>
        </div>
      )}

      {overrun && (
        <p className="effort-hint warn">
          已超过预计时长两倍，结束时需要说明原因。
        </p>
      )}

      <div className="effort-actions">
        <button onClick={onTogglePause}>{session.paused ? "继续" : "暂停"}</button>
        <button onClick={() => setShowDistraction((v) => !v)}>记录分心</button>
        <button className="effort-primary" onClick={() => onFinish("early")}>提前完成</button>
        <button className="effort-danger" onClick={() => onFinish("abandon")}>放弃</button>
      </div>

      {showDistraction && (
        <div className="effort-distraction-form">
          <label>分心类型</label>
          <div className="effort-chips">
            {DISTRACTION_ORDER.map((key) => (
              <button
                key={key}
                type="button"
                className={dType === key ? "active" : ""}
                onClick={() => setDType(key)}
              >
                {DISTRACTION_LABELS[key]}
              </button>
            ))}
          </div>
          <div className="effort-distraction-row">
            <label>
              大致分钟数
              <input type="number" min={1} max={240} value={dMin} onChange={(e) => setDMin(e.target.value)} />
            </label>
            <label className="effort-checkbox">
              <input type="checkbox" checked={dReturned} onChange={(e) => setDReturned(e.target.checked)} />
              已经返回任务
            </label>
            <button className="effort-primary" onClick={submitDistraction}>记录</button>
          </div>
          <p className="effort-hint">分心时间会自动从有效投入中扣除。</p>
        </div>
      )}

      {session.distractions.length > 0 && (
        <ul className="effort-distraction-list">
          {session.distractions.map((d) => (
            <li key={d.id}>
              <span>{DISTRACTION_LABELS[d.type]}</span>
              <strong>{d.minutes} 分</strong>
              <small>{d.returned ? "已返回" : "未返回"}</small>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
