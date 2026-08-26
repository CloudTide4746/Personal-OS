import type { LifeRecord } from "../../types/life";

export function LifeHeatmap({ records, days = 30 }: { records: LifeRecord[]; days?: number }) {
  const counts = new Map<string, number>();
  for (const record of records) counts.set(record.occurredOn, (counts.get(record.occurredOn) ?? 0) + 1);
  const cells = Array.from({ length: days }, (_, index) => {
    const date = new Date();
    date.setHours(12, 0, 0, 0); date.setDate(date.getDate() - (days - index - 1));
    const key = date.toISOString().slice(0, 10); return { key, count: counts.get(key) ?? 0 };
  });
  return <div className="life-heatmap" aria-label={`最近 ${days} 天记录热力图`}>{cells.map((cell) => <span key={cell.key} title={`${cell.key} · ${cell.count} 条`} data-level={Math.min(cell.count, 4)} />)}</div>;
}
