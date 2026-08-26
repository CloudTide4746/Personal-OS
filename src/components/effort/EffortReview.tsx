import { useMemo, useState } from "react";
import {
  COMPLETION_LABELS,
  FOCUS_SCORE_LABELS,
  checkOutput,
  formatDuration,
  hasFailureValue,
  minutes,
  withMetrics,
} from "../../lib/effort";
import type { EffortCompletion, EffortTask } from "../../types/effort";

const COMPLETION_ORDER: EffortCompletion[] = ["completed", "partial", "unfinished", "abandoned"];

interface Props {
  draft: EffortTask;
  onSave: (task: EffortTask) => void;
  onCancel: () => void;
}

export function EffortReview({ draft, onSave, onCancel }: Props) {
  const [completion, setCompletion] = useState<EffortCompletion | null>(null);
  const [output, setOutput] = useState("");
  const [focusScore, setFocusScore] = useState<number | null>(null);
  const [stuckAt, setStuckAt] = useState("");
  const [excluded, setExcluded] = useState("");
  const [nextStep, setNextStep] = useState("");
  const [overrunReason, setOverrunReason] = useState("");
  const [error, setError] = useState("");

  const needFailureFields = completion === "unfinished" || completion === "abandoned";
  const overrun = draft.totalSec > draft.plannedMinutes * 60 * 2;

  const preview = useMemo(
    () =>
      withMetrics({
        ...draft,
        completion,
        output,
        focusScore,
        stuckAt,
        excluded,
        nextStep,
        overrunReason,
      }),
    [draft, completion, output, focusScore, stuckAt, excluded, nextStep, overrunReason],
  );

  const submit = () => {
    if (!completion) {
      setError("请选择完成状态。");
      return;
    }
    const outputCheck = checkOutput(output);
    if (completion === "completed" && !outputCheck.ok) {
      setError(outputCheck.reason);
      return;
    }
    if (!focusScore) {
      setError("请给出主观专注度评分。");
      return;
    }
    if (overrun && overrunReason.trim().length < 4) {
      setError("超过预计时长两倍，请说明原因。");
      return;
    }
    if (needFailureFields && !hasFailureValue({ stuckAt, excluded, nextStep })) {
      setError("未完成的任务必须填写：卡在哪里、已经排除什么、下一步是什么。");
      return;
    }
    setError("");
    onSave(preview);
  };

  return (
    <section className="effort-panel effort-review">
      <div className="effort-panel-heading">
        <div>
          <span>任务复盘</span>
          <h2>{draft.title}</h2>
        </div>
        <small>完成标准：{draft.standard}</small>
      </div>

      <div className="effort-clock-detail">
        <div><span>总计时</span><strong>{minutes(draft.totalSec)} 分</strong></div>
        <div><span>暂停</span><strong>{minutes(draft.pausedSec)} 分</strong></div>
        <div><span>分心</span><strong>{minutes(preview.distractionSec)} 分</strong></div>
        <div><span>实际投入</span><strong>{minutes(preview.actualSec)} 分</strong></div>
        <div><span>有效投入</span><strong>{minutes(preview.effectiveSec)} 分</strong></div>
        <div><span>深度投入</span><strong>{minutes(preview.deepSec)} 分</strong></div>
      </div>

      {draft.integrity !== "clean" && (
        <p className="effort-hint warn">
          {draft.integrity === "confirmed_away"
            ? "本次记录中超过一半时间被自述为离开任务，有效投入按 0 计算。"
            : "本次存在疑似挂机的时段，不计入深度投入。"}
        </p>
      )}

      <div className="effort-field">
        <label>完成状态</label>
        <div className="effort-chips">
          {COMPLETION_ORDER.map((key) => (
            <button
              key={key}
              type="button"
              className={completion === key ? "active" : ""}
              onClick={() => { setCompletion(key); setError(""); }}
            >
              {COMPLETION_LABELS[key]}
            </button>
          ))}
        </div>
      </div>

      <div className="effort-field">
        <label>实际产出</label>
        <textarea
          rows={3}
          value={output}
          placeholder="Git commit ID / 通过的测试 / 完成 20 道题并订正 / 卧推 4 组 60kg"
          onChange={(e) => { setOutput(e.target.value); setError(""); }}
        />
        <p className="effort-hint">
          必须可验证。「学了很多」「大概理解了」「状态不错」不算产出。
        </p>
      </div>

      {needFailureFields && (
        <div className="effort-failure">
          <p className="effort-hint">
            未完成不等于没有价值，但必须写清可复用的信息。只写「太难了」不计入有效产出。
          </p>
          <div className="effort-field">
            <label>卡在哪里</label>
            <input type="text" value={stuckAt} onChange={(e) => { setStuckAt(e.target.value); setError(""); }} />
          </div>
          <div className="effort-field">
            <label>已经排除什么</label>
            <input type="text" value={excluded} onChange={(e) => { setExcluded(e.target.value); setError(""); }} />
          </div>
          <div className="effort-field">
            <label>下一步是什么</label>
            <input type="text" value={nextStep} onChange={(e) => { setNextStep(e.target.value); setError(""); }} />
          </div>
        </div>
      )}

      {overrun && (
        <div className="effort-field">
          <label>超过预计时长两倍的原因</label>
          <input
            type="text"
            value={overrunReason}
            onChange={(e) => { setOverrunReason(e.target.value); setError(""); }}
          />
        </div>
      )}

      <div className="effort-field">
        <label>主观专注度</label>
        <div className="effort-score-list">
          {[1, 2, 3, 4, 5].map((score) => (
            <button
              key={score}
              type="button"
              className={focusScore === score ? "active" : ""}
              onClick={() => { setFocusScore(score); setError(""); }}
            >
              <strong>{score}</strong>
              <span>{FOCUS_SCORE_LABELS[score]}</span>
            </button>
          ))}
        </div>
        <p className="effort-hint">主观评分只是辅助数据，不单独决定最终得分。</p>
      </div>

      {error && <p className="effort-error">{error}</p>}

      <div className="effort-actions">
        <button className="effort-primary" onClick={submit}>保存记录</button>
        <button onClick={onCancel}>返回计时</button>
      </div>
      <p className="effort-hint">
        本次计时 {formatDuration(draft.totalSec)}，不填写产出说明无法标记为完成。
      </p>
    </section>
  );
}
