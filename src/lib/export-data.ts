import { db } from "./db";

const exportTables = [
  db.cbtRecords,
  db.hardStartRecords,
  db.recoveryRecords,
  db.gameToStudyRecords,
  db.activityLog,
  db.ruminationRecords,
  db.upgradeChallenges,
  db.dailyMainTasks,
  db.constructionRecords,
  db.pointLedger,
  db.gameSessions,
  db.rewardCoupons,
  db.dailyReviews,
  db.rewardMilestones,
  db.avoidanceEvents,
  db.avoidanceTimers,
  db.avoidanceDebts,
  db.executionPlans,
  db.executionChecklist,
  db.ideaParking,
  db.backlogMilestones,
  db.stopLists,
  db.effortTasks,
  db.effortDayPlans,
  db.effortPoints,
  db.effortRedemptions,
  db.rpgProfiles,
  db.rpgRecords,
  db.lifeRecords,
  db.lifeSettings,
];

export async function exportAllData() {
  const tableEntries = await Promise.all(
    exportTables.map(async (table) => [table.name, await table.toArray()] as const),
  );
  const tables = Object.fromEntries(tableEntries);
  const totalRecords = tableEntries.reduce((total, [, rows]) => total + rows.length, 0);
  const exportedAt = new Date();
  const payload = {
    format: "workbench-spa-backup",
    version: 1,
    databaseVersion: db.verno,
    exportedAt: exportedAt.toISOString(),
    totalRecords,
    tables,
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  const date = exportedAt.toISOString().slice(0, 10);
  link.href = url;
  link.download = `workbench-backup-${date}.json`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);

  return totalRecords;
}
