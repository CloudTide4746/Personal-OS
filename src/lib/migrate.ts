import { db } from "./db";
import { RECORD_LIMIT } from "./constants";

// ── Main migration entry ──
export async function migrateFromLocalStorage(): Promise<void> {
  const migrated = localStorage.getItem("__migrated_to_dexie_v1");
  if (migrated) return;

  // If DB already has data, skip (migration marker may have been lost)
  const count = await db.cbtRecords.count();
  if (count > 0) {
    localStorage.setItem("__migrated_to_dexie_v1", "true");
    return;
  }

  console.log("Migrating from localStorage to IndexedDB...");
  await migrateCbtRecords();
  await migrateHardStartRecords();
  await migrateRecoveryRecords();
  await migrateActivityLogs();

  localStorage.setItem("__migrated_to_dexie_v1", "true");
  console.log("Migration complete.");
}

// ── CBT Records ──
async function migrateCbtRecords(): Promise<void> {
  const raw = localStorage.getItem("cbt_records");
  if (!raw) return;
  try {
    const records: Record<string, unknown>[] = JSON.parse(raw);
    const capped = records.slice(0, RECORD_LIMIT);
    for (const r of capped) {
      await db.cbtRecords.add({
        legacyId: (r.id as string) || crypto.randomUUID(),
        createdAt: new Date((r.date as string) || Date.now()),
        updatedAt: new Date((r.date as string) || Date.now()),
        event: (r.event as string) || "",
        autoThought: (r.autoThought as string) || "",
        anxietyBefore: (r.anxietyBefore as number) ?? 0,
        sadnessBefore: (r.sadnessBefore as number) ?? 0,
        shameBefore: (r.shameBefore as number) ?? 0,
        angerBefore: (r.angerBefore as number) ?? 0,
        behavior: (r.behavior as string) || "",
        fact: (r.fact as string) || "",
        interpretation: (r.interpretation as string) || "",
        prediction: (r.prediction as string) || "",
        targetThought: (r.targetThought as string) || "",
        evidenceFor: (r.evidenceFor as string) || "",
        evidenceAgainst: (r.evidenceAgainst as string) || "",
        distortions: (r.distortions as import("../types/cbt").DistortionKey[]) || [],
        friendView: (r.friendView as string) || "",
        confirmed: (r.confirmed as string) || "",
        exaggerated: (r.exaggerated as string) || "",
        accurate: (r.accurate as string) || "",
        actionMini: (r.actionMini as string) || "",
        problemType: (r.problemType as "solvable" | "pending" | "uncontrollable") || "solvable",
        solvableWhat: (r.solvableWhat as string) || "",
        solvablePlan: (r.solvablePlan as string) || "",
        pendingWhen: (r.pendingWhen as string) || "",
        actionWhat: (r.actionWhat as string) || "",
        actionWhen: (r.actionWhen as string) || "",
        actionDuration: (r.actionDuration as string) || "",
        actionDone: (r.actionDone as string) || "",
        experiment: (r.experiment as string) || "",
        anxietyAfter: (r.anxietyAfter as number) ?? 0,
        sadnessAfter: (r.sadnessAfter as number) ?? 0,
        shameAfter: (r.shameAfter as number) ?? 0,
        angerAfter: (r.angerAfter as number) ?? 0,
        oldThought: (r.oldThought as string) || "",
        newThought: (r.newThought as string) || "",
        actionToday: (r.actionToday as string) || "",
        aiNote: (r.aiNote as string) || "",
      });
    }
    console.log(`Migrated ${capped.length} CBT records`);
  } catch (e) {
    console.error("Failed to migrate CBT records:", e);
  }
}

// ── Hard Start Records ──
async function migrateHardStartRecords(): Promise<void> {
  const raw = localStorage.getItem("hardstart_records");
  if (!raw) return;
  try {
    const records: Record<string, unknown>[] = JSON.parse(raw);
    const capped = records.slice(0, RECORD_LIMIT);
    for (const r of capped) {
      await db.hardStartRecords.add({
        legacyId: (r.id as string) || crypto.randomUUID(),
        createdAt: new Date((r.date as string) || Date.now()),
        topic: (r.topic as string) || "",
        purpose: (r.purpose as string) || "",
        reconOnly: !!(r.reconOnly as boolean),
        cutOffChecks: (r.cutOffChecks as string[]) || [],
        allowBad: !!(r.allowBad as boolean),
        resistance: (r.resistance as import("../types/hard-start").HardStartResistance) || null,
        experiment: (r.experiment as string) || "",
        firstAction: (r.firstAction as string) || "",
        durationMin: (r.durationMin as number) || 20,
        actualMin: (r.actualMin as number) || (r.durationMin as number) || 20,
        done: (r.done as string) || "",
        blocker: (r.blocker as string) || "",
        nextStep: (r.nextStep as string) || "",
        verdict: (r.verdict as import("../types/hard-start").HardStartVerdict) || null,
      });
    }
    console.log(`Migrated ${capped.length} hard-start records`);
  } catch (e) {
    console.error("Failed to migrate hard-start records:", e);
  }
}

// ── Focus Recovery Records ──
async function migrateRecoveryRecords(): Promise<void> {
  const raw = localStorage.getItem("recovery_records");
  if (!raw) return;
  try {
    const records: Record<string, unknown>[] = JSON.parse(raw);
    const capped = records.slice(0, RECORD_LIMIT);
    for (const r of capped) {
      await db.recoveryRecords.add({
        legacyId: (r.id as string) || crypto.randomUUID(),
        createdAt: new Date((r.date as string) || Date.now()),
        whereWasI: (r.whereWasI as string) || "",
        nextStep: (r.nextStep as string) || "",
        blocker: (r.blocker as string) || "",
        cutChecks: (r.cutChecks as string[]) || [],
        bodyActivity: (r.bodyActivity as import("../types/focus-recovery").BodyActivity) || null,
        bodyDuration: (r.bodyDuration as number) || 5,
        coolDuration: (r.coolDuration as number) || 3,
        verdict: (r.verdict as import("../types/focus-recovery").RecoveryVerdict) || null,
      });
    }
    console.log(`Migrated ${capped.length} recovery records`);
  } catch (e) {
    console.error("Failed to migrate recovery records:", e);
  }
}

// ── Activity Logs (cbt_open, switch_log, hardstart_open, recovery_open) ──
async function migrateActivityLogs(): Promise<void> {
  const mappings: { key: string; tool: "cbt" | "game-to-study" | "hard-start" | "focus-recovery" }[] = [
    { key: "cbt_open", tool: "cbt" },
    { key: "switch_log", tool: "game-to-study" },
    { key: "hardstart_open", tool: "hard-start" },
    { key: "recovery_open", tool: "focus-recovery" },
  ];

  let total = 0;
  for (const mapping of mappings) {
    const raw = localStorage.getItem(mapping.key);
    if (!raw) continue;
    try {
      const entries: { date: string }[] = JSON.parse(raw);
      const capped = entries.slice(0, RECORD_LIMIT);
      for (const e of capped) {
        await db.activityLog.add({
          tool: mapping.tool,
          event: "open",
          createdAt: new Date(e.date),
        });
      }
      total += capped.length;
    } catch (e) {
      console.error(`Failed to migrate ${mapping.key}:`, e);
    }
  }
  console.log(`Migrated ${total} activity log entries`);
}
