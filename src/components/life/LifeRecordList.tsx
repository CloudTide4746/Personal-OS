import { archiveLifeRecord, deleteLifeRecord, restoreLifeRecord, updateLifeRecord } from "../../lib/life-data";
import type { LifeModuleDefinition, LifeRecord } from "../../types/life";

export function LifeRecordList({ module, records }: { module: LifeModuleDefinition; records: LifeRecord[] }) {
  if (!records.length) return <div className="life-empty"><strong>这里还没有记录</strong><p>从右侧快速新增开始。以后所有趋势和报告，都会从这些真实记录里长出来。</p></div>;
  return <div className="life-record-list">{records.map((record) => (
    <article className={`life-record ${record.archivedAt ? "archived" : ""}`} key={record.id}>
      <div className="life-record-date"><strong>{record.occurredOn.slice(8,10)}</strong><span>{record.occurredOn.slice(5,7)}月</span></div>
      <div className="life-record-content">
        <div className="life-record-title"><span>{record.kind}</span><h3>{record.title}</h3></div>
        <div className="life-record-meta">
          <select value={record.status} onChange={(event) => record.id && updateLifeRecord(record.id, { status: event.target.value })}>{module.statuses.map((option) => <option key={option.value}>{option.label}</option>)}</select>
          {Object.entries(record.payload).filter(([, value]) => value !== "" && value !== 0).slice(0, 4).map(([key, value]) => <span key={key}>{module.fields.find((field) => field.key === key)?.label ?? key}：{String(value)}</span>)}
          {record.tags.map((tag) => <i key={tag}>#{tag}</i>)}
        </div>
        {record.note && <p>{record.note}</p>}
      </div>
      <div className="life-record-actions">
        <button onClick={() => record.id && (record.archivedAt ? restoreLifeRecord(record.id) : archiveLifeRecord(record.id))}>{record.archivedAt ? "恢复" : "归档"}</button>
        <button className="danger" onClick={() => record.id && window.confirm("确定永久删除这条记录吗？") && deleteLifeRecord(record.id)}>删除</button>
      </div>
    </article>
  ))}</div>;
}
