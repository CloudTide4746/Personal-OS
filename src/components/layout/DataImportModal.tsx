import { useState } from "react";
import { useUIStore } from "../../stores/uiStore";
import { db } from "../../lib/db";
import { RECORD_LIMIT } from "../../lib/constants";
import type {
  AvoidanceDebt, AvoidanceEvent, AvoidanceTimer, BacklogMilestone,
  ExecutionChecklistItem, ExecutionPlan, IdeaParkingItem, StopList,
} from "../../types";

export function DataImportModal() {
  const open = useUIStore((s) => s.importModalOpen);
  const setOpen = useUIStore((s) => s.setImportModalOpen);
  const showToast = useUIStore((s) => s.showToast);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "parsing" | "importing" | "done" | "error">("idle");
  const [result, setResult] = useState<string[]>([]);

  const handleImport = async () => {
    if (!text.trim()) return;
    setStatus("parsing");
    try {
      const data = JSON.parse(text);
      const logs: string[] = [];
      setStatus("importing");

      // CBT records
      if (Array.isArray(data.cbt_records)) {
        const capped = data.cbt_records.slice(0, RECORD_LIMIT);
        for (const r of capped) {
          await db.cbtRecords.add({
            legacyId: r.id || crypto.randomUUID(),
            createdAt: new Date(r.date || Date.now()),
            updatedAt: new Date(r.date || Date.now()),
            event: r.event || "",
            autoThought: r.autoThought || "",
            anxietyBefore: r.anxietyBefore ?? 0,
            sadnessBefore: r.sadnessBefore ?? 0,
            shameBefore: r.shameBefore ?? 0,
            angerBefore: r.angerBefore ?? 0,
            behavior: r.behavior || "",
            fact: r.fact || "",
            interpretation: r.interpretation || "",
            prediction: r.prediction || "",
            targetThought: r.targetThought || "",
            evidenceFor: r.evidenceFor || "",
            evidenceAgainst: r.evidenceAgainst || "",
            distortions: r.distortions || [],
            friendView: r.friendView || "",
            confirmed: r.confirmed || "",
            exaggerated: r.exaggerated || "",
            accurate: r.accurate || "",
            actionMini: r.actionMini || "",
            problemType: r.problemType || "solvable",
            solvableWhat: r.solvableWhat || "",
            solvablePlan: r.solvablePlan || "",
            pendingWhen: r.pendingWhen || "",
            actionWhat: r.actionWhat || "",
            actionWhen: r.actionWhen || "",
            actionDuration: r.actionDuration || "",
            actionDone: r.actionDone || "",
            experiment: r.experiment || "",
            anxietyAfter: r.anxietyAfter ?? 0,
            sadnessAfter: r.sadnessAfter ?? 0,
            shameAfter: r.shameAfter ?? 0,
            angerAfter: r.angerAfter ?? 0,
            oldThought: r.oldThought || "",
            newThought: r.newThought || "",
            actionToday: r.actionToday || "",
            aiNote: r.aiNote || "",
          });
        }
        logs.push(`✅ CBT 治疗记录：${capped.length} 条`);
      }

      // HardStart records
      if (Array.isArray(data.hardstart_records)) {
        const capped = data.hardstart_records.slice(0, RECORD_LIMIT);
        for (const r of capped) {
          await db.hardStartRecords.add({
            legacyId: r.id || crypto.randomUUID(),
            createdAt: new Date(r.date || Date.now()),
            topic: r.topic || "",
            purpose: r.purpose || "",
            reconOnly: !!r.reconOnly,
            cutOffChecks: r.cutOffChecks || [],
            allowBad: !!r.allowBad,
            resistance: r.resistance || null,
            experiment: r.experiment || "",
            firstAction: r.firstAction || "",
            durationMin: r.durationMin || 20,
            actualMin: r.actualMin || r.durationMin || 20,
            done: r.done || "",
            blocker: r.blocker || "",
            nextStep: r.nextStep || "",
            verdict: r.verdict || null,
          });
        }
        logs.push(`✅ 难事启动记录：${capped.length} 条`);
      }

      // Focus Recovery records
      if (Array.isArray(data.recovery_records)) {
        const capped = data.recovery_records.slice(0, RECORD_LIMIT);
        for (const r of capped) {
          await db.recoveryRecords.add({
            legacyId: r.id || crypto.randomUUID(),
            createdAt: new Date(r.date || Date.now()),
            whereWasI: r.whereWasI || "",
            nextStep: r.nextStep || "",
            blocker: r.blocker || "",
            cutChecks: r.cutChecks || [],
            bodyActivity: r.bodyActivity || null,
            bodyDuration: r.bodyDuration || 5,
            coolDuration: r.coolDuration || 3,
            verdict: r.verdict || null,
          });
        }
        logs.push(`✅ 专注力恢复记录：${capped.length} 条`);
      }

      if (Array.isArray(data.rumination_records)) {
        const capped = data.rumination_records.slice(0, RECORD_LIMIT);
        for (const r of capped) {
          await db.ruminationRecords.add({
            legacyId: r.legacyId || r.id || crypto.randomUUID(), createdAt: new Date(r.createdAt || r.date || Date.now()),
            kind: r.kind === "cut" ? "cut" : "violation", triggers: r.triggers || [], summary: r.summary || "",
            durationMinutes: Number(r.durationMinutes) || 0, importantTaskPending: !!r.importantTaskPending,
            exercisedToday: !!r.exercisedToday, strengthTrainedToday: !!r.strengthTrainedToday,
            recommendedPenalty: r.recommendedPenalty || null, actualPenalty: r.actualPenalty || null,
            changeReason: r.changeReason || "", status: r.status || "completed",
            startDeadlineAt: r.startDeadlineAt ? new Date(r.startDeadlineAt) : null,
            startedAt: r.startedAt ? new Date(r.startedAt) : null,
            executionEndsAt: r.executionEndsAt ? new Date(r.executionEndsAt) : null, output: r.output || "",
          });
        }
        logs.push(`✅ 反刍拦截记录：${capped.length} 条`);
      }

      if (data.execution_avoidance && typeof data.execution_avoidance === "object") {
        const bundle = data.execution_avoidance;
        const revive = (record: Record<string, unknown>) => {
          const result = { ...record };
          for (const key of [
            "createdAt", "discoveredAt", "startedAt", "stoppedAt", "invalidAt", "startDeadlineAt",
            "dueAt", "segmentEndsAt", "updatedAt", "reviewAt", "slotAvailableAt", "completedAt",
            "removedAt", "approvedAt", "resistedRewardedAt", "rewardGrantedAt",
          ]) {
            if (result[key]) result[key] = new Date(result[key] as string);
          }
          delete result.id;
          return result;
        };
        const capped = (value: unknown) => Array.isArray(value) ? value.slice(0, RECORD_LIMIT).map(revive) : [];
        const events = capped(bundle.events) as unknown as AvoidanceEvent[];
        const timers = capped(bundle.timers) as unknown as AvoidanceTimer[];
        const debts = capped(bundle.debts) as unknown as AvoidanceDebt[];
        const plans = capped(bundle.plans) as unknown as ExecutionPlan[];
        const checklist = capped(bundle.checklist) as unknown as ExecutionChecklistItem[];
        const parking = capped(bundle.parking) as unknown as IdeaParkingItem[];
        const milestones = capped(bundle.milestones) as unknown as BacklogMilestone[];
        const stopLists = capped(bundle.stopLists) as unknown as StopList[];
        await db.transaction("rw", [
          db.avoidanceEvents, db.avoidanceTimers, db.avoidanceDebts, db.executionPlans,
          db.executionChecklist, db.ideaParking, db.backlogMilestones, db.stopLists,
        ], async () => {
          if (events.length) await db.avoidanceEvents.bulkAdd(events);
          if (timers.length) await db.avoidanceTimers.bulkAdd(timers);
          if (debts.length) await db.avoidanceDebts.bulkAdd(debts);
          if (plans.length) await db.executionPlans.bulkAdd(plans);
          if (checklist.length) await db.executionChecklist.bulkAdd(checklist);
          if (parking.length) await db.ideaParking.bulkAdd(parking);
          if (milestones.length) await db.backlogMilestones.bulkAdd(milestones);
          if (stopLists.length) await db.stopLists.bulkAdd(stopLists);
        });
        logs.push(`✅ 执行防逃避数据：${events.length + timers.length + debts.length + plans.length + checklist.length + parking.length + milestones.length + stopLists.length} 条`);
      }

      // Activity logs
      const activityMappings: { key: string; tool: string }[] = [
        { key: "cbt_open", tool: "cbt" },
        { key: "switch_log", tool: "game-to-study" },
        { key: "hardstart_open", tool: "hard-start" },
        { key: "recovery_open", tool: "focus-recovery" },
      ];
      let activityCount = 0;
      for (const m of activityMappings) {
        if (Array.isArray(data[m.key])) {
          const capped = data[m.key].slice(0, RECORD_LIMIT);
          for (const e of capped) {
            await db.activityLog.add({
              tool: m.tool as "cbt" | "game-to-study" | "hard-start" | "focus-recovery",
              event: "open",
              createdAt: new Date(e.date),
            });
          }
          activityCount += capped.length;
        }
      }
      if (activityCount > 0) logs.push(`✅ 活动日志：${activityCount} 条`);

      // Set migration marker so auto-migration doesn't run again
      localStorage.setItem("__migrated_to_dexie_v1", "true");

      setResult(logs);
      setStatus("done");
      showToast("数据导入完成！");
    } catch {
      setStatus("error");
      showToast("JSON 格式错误，请检查复制的内容是否完整");
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30">
      <div
        className="bg-card rounded-[20px] shadow-lg border border-border max-w-[680px] w-full mx-4 max-h-[88vh] flex flex-col animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-border">
          <h2 className="text-xl font-bold text-text">📥 导入旧数据</h2>
          <button
            onClick={() => { setOpen(false); setText(""); setStatus("idle"); setResult([]); }}
            className="w-11 h-11 inline-flex items-center justify-center rounded-full text-muted hover:text-text hover:bg-bg text-2xl leading-none cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <div className="p-6 sm:p-8 overflow-y-auto flex-1">
          {status === "done" ? (
            <div>
              <p className="text-sm text-text font-semibold mb-3">导入结果：</p>
              <div className="space-y-1 mb-4">
                {result.map((r, i) => (
                  <p key={i} className="text-sm text-muted">{r}</p>
                ))}
              </div>
              <button
                onClick={() => { setOpen(false); setText(""); setStatus("idle"); setResult([]); }}
                className="w-full min-h-12 px-6 py-3 rounded-xl bg-accent-green text-white font-semibold text-base cursor-pointer hover:opacity-90 transition"
              >
                完成
              </button>
            </div>
          ) : (
            <>
              <div className="mb-3 p-3 bg-accent-green-soft border border-[#c4d9ce] rounded-md">
                <p className="text-xs text-accent-green-deep leading-relaxed">
                  <strong>如何获取旧数据：</strong><br />
                  1. 在浏览器新标签页打开 <code className="bg-white px-1 rounded">bridge.html</code>（位于旧工具箱目录）<br />
                  2. 点击「一键复制」按钮<br />
                  3. 回到此页面，粘贴到下方输入框<br />
                  4. 点击「开始导入」
                </p>
              </div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="将 bridge.html 中复制的 JSON 数据粘贴到这里..."
                className="w-full h-[280px] text-sm font-mono p-4 border border-border rounded-xl resize-none focus:ring-2 focus:ring-accent-green/20 focus:border-accent-green transition"
                disabled={status === "importing"}
              />
              {status === "error" && (
                <p className="text-xs text-warn mt-2">❌ JSON 格式错误，请确保复制了完整内容。</p>
              )}
              <button
                onClick={handleImport}
                disabled={!text.trim() || status === "importing"}
                className="w-full min-h-12 mt-4 px-6 py-3 rounded-xl bg-accent-green text-white font-semibold text-base cursor-pointer hover:opacity-90 transition disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {status === "importing" ? "导入中..." : "开始导入"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Backdrop */}
      <div className="absolute inset-0 -z-10" onClick={() => { setOpen(false); setText(""); setStatus("idle"); setResult([]); }} />
    </div>
  );
}
