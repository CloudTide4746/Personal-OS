import { useMemo, useState, type CSSProperties } from "react";
import { Navigate, useParams } from "react-router-dom";
import { lifeModuleMap } from "../config/life-modules";
import { useLifeRecords } from "../hooks/useLifeData";
import { exportModuleCsv, exportModuleExcel } from "../lib/life-data";
import type { LifeModuleId } from "../types/life";
import { LifeRecordForm } from "../components/life/LifeRecordForm";
import { LifeRecordList } from "../components/life/LifeRecordList";
import { LifeHeatmap } from "../components/life/LifeHeatmap";
import { BackupCenter } from "../components/life/BackupCenter";
import { LifeSpecialPanel } from "../components/life/LifeSpecialPanel";

export default function LifeModulePage() {
  const { moduleId } = useParams();
  const module = lifeModuleMap[moduleId as LifeModuleId];
  const records = useLifeRecords(module?.id ?? "today");
  const [query, setQuery] = useState("");
  const [kind, setKind] = useState("全部");
  const [showArchived, setShowArchived] = useState(false);
  const filtered = useMemo(() => records.filter((record) => (showArchived || !record.archivedAt) && (kind === "全部" || record.kind === kind) && (!query || `${record.title} ${record.note} ${record.tags.join(" ")} ${JSON.stringify(record.payload)}`.toLowerCase().includes(query.toLowerCase()))), [records, showArchived, kind, query]);
  if (!module) return <Navigate to="/life/today" replace />;
  const thisMonth = records.filter((record) => record.occurredOn.startsWith(new Date().toISOString().slice(0,7))).length;
  const completed = records.filter((record) => /完成|成功|已记录|已入账/.test(record.status)).length;
  return <div className="life-page" style={{ "--life-accent": module.accent } as CSSProperties}>
    <header className="life-hero">
      <div><span>{module.eyebrow}</span><h1>{module.title}</h1><p>{module.description}</p></div>
      <div className="life-hero-mark" aria-hidden="true">{module.icon}</div>
    </header>
    <section className="life-signal-strip">
      <div><span>全部记录</span><strong>{records.length}</strong></div><div><span>本月新增</span><strong>{thisMonth}</strong></div><div><span>完成或确认</span><strong>{completed}</strong></div><div className="life-heatmap-wrap"><span>最近 30 天</span><LifeHeatmap records={records} /></div>
    </section>
    <LifeSpecialPanel module={module} records={records} />
    {module.id === "backup" && <BackupCenter />}
    <div className="life-layout">
      <main>
        <div className="life-toolbar">
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="搜索标题、备注或标签" />
          <select value={kind} onChange={(event) => setKind(event.target.value)}><option>全部</option>{module.kinds.map((option) => <option key={option.value}>{option.label}</option>)}</select>
          <label><input type="checkbox" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} /> 显示归档</label>
          <button onClick={() => exportModuleCsv(module.id)}>导出 CSV</button>
          <button onClick={() => exportModuleExcel(module.id)}>导出 Excel</button>
        </div>
        <LifeRecordList module={module} records={filtered} />
      </main>
      <aside><LifeRecordForm module={module} /><section className="life-feature-index"><span>MODULE CAPABILITIES</span><h2>功能目录</h2><ul>{module.features.map((feature) => <li key={feature}>{feature}</li>)}</ul></section></aside>
    </div>
  </div>;
}
