import type { RpgAttribute, RpgProfile, RpgRecord } from "../types/rpg";
import { RPG_ATTRIBUTES } from "../types/rpg";

export const ATTRIBUTE_META: Record<RpgAttribute, { label: string; english: string; mark: string; color: string; soft: string }> = {
  intelligence: { label: "智力", english: "INTELLIGENCE", mark: "智", color: "#315fce", soft: "#edf2ff" },
  strength: { label: "力量", english: "STRENGTH", mark: "力", color: "#ba4b3f", soft: "#fff0ed" },
  charisma: { label: "魅力", english: "CHARISMA", mark: "魅", color: "#a35c16", soft: "#fff5e7" },
  wealth: { label: "财富", english: "WEALTH", mark: "财", color: "#26785c", soft: "#e9f6f0" },
  reputation: { label: "声望", english: "REPUTATION", mark: "誉", color: "#7653b5", soft: "#f3effc" },
  equipment: { label: "装备", english: "EQUIPMENT", mark: "装", color: "#3f6878", soft: "#edf5f7" },
};

export function emptyRpgXp(): Record<RpgAttribute, number> {
  return { intelligence: 0, strength: 0, charisma: 0, wealth: 0, reputation: 0, equipment: 0 };
}

export function getAttributeTotals(profile?: RpgProfile, records: RpgRecord[] = []) {
  const totals = { ...(profile?.initialXp ?? emptyRpgXp()) };
  for (const record of records) totals[record.attribute] = roundXp(totals[record.attribute] + record.xp);
  return totals;
}

export function roundXp(value: number) {
  return Math.round(value * 10) / 10;
}

export function formatXp(value: number) {
  return roundXp(value).toLocaleString("zh-CN", { maximumFractionDigits: 1 });
}

export function getActiveDays(records: RpgRecord[]) {
  return new Set(records.map((record) => localDayKey(new Date(record.createdAt)))).size;
}

export function getCurrentStreak(records: RpgRecord[]) {
  const days = new Set(records.map((record) => localDayKey(new Date(record.createdAt))));
  const cursor = new Date();
  cursor.setHours(12, 0, 0, 0);
  if (!days.has(localDayKey(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(localDayKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function getLastSevenDays(records: RpgRecord[]) {
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    const key = localDayKey(date);
    const dayRecords = records.filter((record) => localDayKey(new Date(record.createdAt)) === key);
    return {
      key,
      label: index === 6 ? "今天" : `${date.getMonth() + 1}/${date.getDate()}`,
      xp: roundXp(dayRecords.reduce((sum, record) => sum + record.xp, 0)),
      count: dayRecords.length,
    };
  });
}

export function hasAllAttributes(records: RpgRecord[]) {
  const touched = new Set(records.map((record) => record.attribute));
  return RPG_ATTRIBUTES.every((attribute) => touched.has(attribute));
}

function localDayKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
