import { useState } from "react";
import { db } from "../../lib/db";
import {
  CATEGORY_LABELS,
  COMPLETION_LABELS,
  DISTRACTION_LABELS,
  checkOutput,
  minutes,
  withMetrics,
} from "../../lib/effort";
import { syncPoints } from "../../hooks/useEffort";
import type { EffortTask } from "../../types/effort";

interface Props {
  tasks: EffortTask[];
}

export function EffortRecords({ tasks }: Props) {
  const [openId, setOpenId] = useState<number | null>(null);
  const [editOutput, setEditOutput] = useState("");
  const [editReason, setEditReason] = useState("");
  const [showDeleted, setShowDeleted] = useState(false);

  const visible = tasks.filter((t) => (showDeleted ? true : !t.deletedAt));

  const startEdit = (task: EffortTask) => {
    setOpenId(task.id ?? null);
    setEditOutput(task.output);
    setEditReason("");
  };

  const saveEdit = async (task: EffortTask) => {
    if (editReason.trim().length < 2 || editOutput.trim() === task.output.trim()) return;
    const updated = withMetrics({
      ...task,
      output: editOutput.trim(),
      edits: [
        ...task.edits,
        { at: new Date(), field: "output", from: task.output, to: editOutput.trim(), reason: editReason.trim() },
      ],
    });
    await db.effortTasks.put(updated);
    await syncPoints(task.dateKey);
    setOpenId(null);
  };

  const softDelete = async (task: EffortTask) => {
    const reason = window.prompt("删除记录必须填写原因。记录会保留并标记为已删除：");
    if (!reason || reason.trim().length < 2) return;
    await db.effortTasks.update(task.id!, { deletedAt: new Date(), deleteReason: reason.trim() });
    await syncPoints(task.dateKey);
  };

  return (
    <section className="effort-panel">
      <div className="effort-panel-heading">
        <div>
          <span>全部记录</span>
          <h2>共 {visible.length} 条</h2>
        </div>
        <label className="effort-checkbox">
          <input type="checkbox" checked={showDeleted} onChange={(e) => setShowDeleted(e.target.checked)} />
          显示已删除
        </label>
      </div>

      <p className="effort-hint">
        失败记录不能被隐藏。删除需要填写原因，且记录本身会保留，用于判断真实执行情况。
      </p>

      {visible.length === 0 && <p className="effort-hint">还没有任何计时记录。</p>}

      <ul className="effort-records">
        {visible.map((task) => (
          <li key={task.id} className={task.deletedAt ? "deleted" : ""}>
            <div className="effort-record-top">
              <span className="effort-tag">{CATEGORY_LABELS[task.category]}</span>
              <strong>{task.title}</strong>
              <small>{task.dateKey}</small>
              {task.isBackfill && <span className="effort-flag">补录</span>}
              {task.integrity !== "clean" && <span className="effort-flag warn">疑似挂机</span>}
              {task.deletedAt && <span className="effort-flag warn">已删除</span>}
            </div>

            <div className="effort-record-metrics">
              <span>计时 {minutes(task.totalSec)} 分</span>
              <span>实际 {minutes(task.actualSec)} 分</span>
              <span>有效 {minutes(task.effectiveSec)} 分</span>
              <span>深度 {minutes(task.deepSec)} 分</span>
              <span>{task.completion ? COMPLETION_LABELS[task.completion] : "未复盘"}</span>
              <span>专注度 {task.focusScore ?? "-"}</span>
            </div>

            <p className="effort-record-output">
              产出：{task.output || "（未填写）"}
              {!checkOutput(task.output).ok && task.output && "（未通过可验证检查）"}
            </p>

            {task.stuckAt && (
              <p className="effort-hint">
                卡点：{task.stuckAt} · 已排除：{task.excluded} · 下一步：{task.nextStep}
              </p>
            )}

            {task.distractions.length > 0 && (
              <p className="effort-hint">
                分心：{task.distractions.map((d) => `${DISTRACTION_LABELS[d.type]} ${d.minutes}分`).join("、")}
              </p>
            )}

            {task.overrunReason && <p className="effort-hint">超时原因：{task.overrunReason}</p>}
            {task.deleteReason && <p className="effort-hint warn">删除原因：{task.deleteReason}</p>}

            {task.edits.length > 0 && (
              <details className="effort-history">
                <summary>修改历史（{task.edits.length}）</summary>
                <ul>
                  {task.edits.map((edit, i) => (
                    <li key={i}>
                      {new Date(edit.at).toLocaleString("zh-CN")} · {edit.field}：
                      「{edit.from || "空"}」→「{edit.to}」· 原因：{edit.reason}
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {!task.deletedAt && (
              <div className="effort-record-actions">
                {openId === task.id ? (
                  <>
                    <textarea
                      rows={2}
                      value={editOutput}
                      onChange={(e) => setEditOutput(e.target.value)}
                      placeholder="修改后的产出"
                    />
                    <input
                      type="text"
                      value={editReason}
                      onChange={(e) => setEditReason(e.target.value)}
                      placeholder="修改原因（必填，会保留历史）"
                    />
                    <button className="effort-primary" onClick={() => saveEdit(task)}>保存修改</button>
                    <button onClick={() => setOpenId(null)}>取消</button>
                  </>
                ) : (
                  <>
                    <button onClick={() => startEdit(task)}>修改产出</button>
                    <button className="effort-danger" onClick={() => softDelete(task)}>删除</button>
                  </>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
