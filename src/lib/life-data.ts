import { db } from "./db";
import type { LifeModuleId, LifeRecord } from "../types/life";

export function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export async function addLifeRecord(input: Omit<LifeRecord, "id" | "createdAt" | "updatedAt">) {
  const now = new Date();
  return db.lifeRecords.add({ ...input, createdAt: now, updatedAt: now });
}

export async function updateLifeRecord(id: number, changes: Partial<LifeRecord>) {
  return db.lifeRecords.update(id, { ...changes, updatedAt: new Date() });
}

export async function archiveLifeRecord(id: number) {
  return db.lifeRecords.update(id, { archivedAt: new Date(), updatedAt: new Date() });
}

export async function restoreLifeRecord(id: number) {
  return db.lifeRecords.update(id, { archivedAt: undefined, updatedAt: new Date() });
}

export async function deleteLifeRecord(id: number) {
  return db.lifeRecords.delete(id);
}

function download(content: BlobPart, type: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function csvCell(value: unknown) {
  const text = value == null ? "" : String(value);
  return `"${text.replaceAll('"', '""')}"`;
}

export async function exportModuleCsv(module: LifeModuleId) {
  const rows = await db.lifeRecords.where("module").equals(module).toArray();
  const payloadKeys = Array.from(new Set(rows.flatMap((row) => Object.keys(row.payload))));
  const headers = ["id", "kind", "title", "status", "occurredOn", "numericValue", "tags", "note", ...payloadKeys];
  const lines = [headers.map(csvCell).join(",")];
  for (const row of rows) {
    const base: Record<string, unknown> = { ...row, tags: row.tags.join("|") };
    lines.push(headers.map((key) => csvCell(key in row.payload ? row.payload[key] : base[key])).join(","));
  }
  download(`\ufeff${lines.join("\r\n")}`, "text/csv;charset=utf-8", `${module}-${todayKey()}.csv`);
  return rows.length;
}

export async function exportModuleExcel(module: LifeModuleId) {
  const rows = await db.lifeRecords.where("module").equals(module).toArray();
  const payloadKeys = Array.from(new Set(rows.flatMap((row) => Object.keys(row.payload))));
  const headers = ["id", "kind", "title", "status", "occurredOn", "numericValue", "tags", "note", ...payloadKeys];
  const escape = (value: unknown) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
  const body = rows.map((row) => {
    const base: Record<string, unknown> = { ...row, tags: row.tags.join("|") };
    return `<tr>${headers.map((key) => `<td>${escape(key in row.payload ? row.payload[key] : base[key])}</td>`).join("")}</tr>`;
  }).join("");
  const html = `\ufeff<html><head><meta charset="UTF-8"></head><body><table><thead><tr>${headers.map((header) => `<th>${escape(header)}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></body></html>`;
  download(html, "application/vnd.ms-excel;charset=utf-8", `${module}-${todayKey()}.xls`);
  return rows.length;
}

function reviveDates(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reviveDates);
  if (!value || typeof value !== "object") return value;
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if ((key.endsWith("At") || key === "createdAt" || key === "updatedAt") && typeof item === "string") {
      const date = new Date(item);
      result[key] = Number.isNaN(date.getTime()) ? item : date;
    } else {
      result[key] = reviveDates(item);
    }
  }
  return result;
}

export async function importWorkbenchBackup(file: File, mode: "merge" | "replace") {
  const parsed = JSON.parse(await file.text()) as { format?: string; tables?: Record<string, unknown[]> };
  if (parsed.format !== "workbench-spa-backup" || !parsed.tables) throw new Error("这不是有效的工作台备份文件");
  const available = new Map(db.tables.map((table) => [table.name, table]));
  let imported = 0;
  await db.transaction("rw", db.tables, async () => {
    if (mode === "replace") await Promise.all(db.tables.map((table) => table.clear()));
    for (const [name, rawRows] of Object.entries(parsed.tables!)) {
      const table = available.get(name);
      if (!table || !Array.isArray(rawRows)) continue;
      const rows = reviveDates(rawRows) as Record<string, unknown>[];
      if (rows.length) await table.bulkPut(rows);
      imported += rows.length;
    }
  });
  return imported;
}
