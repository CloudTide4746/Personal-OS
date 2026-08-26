import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../lib/db";
import type { LifeModuleId } from "../types/life";

export function useLifeRecords(module: LifeModuleId) {
  return useLiveQuery(
    () => db.lifeRecords.where("module").equals(module).reverse().sortBy("createdAt"),
    [module],
    [],
  );
}

export function useAllLifeRecords() {
  return useLiveQuery(() => db.lifeRecords.orderBy("createdAt").reverse().toArray(), [], []);
}

export function useLifeSetting<T>(key: string, fallback: T) {
  return useLiveQuery(async () => (await db.lifeSettings.get(key))?.value as T ?? fallback, [key], fallback);
}

export async function setLifeSetting(key: string, value: unknown) {
  await db.lifeSettings.put({ key, value, updatedAt: new Date() });
}
