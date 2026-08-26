import { useMemo, useState, type FormEvent } from "react";
import { addLifeRecord, todayKey } from "../../lib/life-data";
import type { LifeModuleDefinition } from "../../types/life";

export function LifeRecordForm({ module, onSaved }: { module: LifeModuleDefinition; onSaved?: () => void }) {
  const initial = useMemo(() => Object.fromEntries(module.fields.map((field) => [field.key, ""])), [module]);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState(module.kinds[0]?.value ?? "记录");
  const [status, setStatus] = useState(module.statuses[0]?.value ?? "已记录");
  const [occurredOn, setOccurredOn] = useState(todayKey());
  const [note, setNote] = useState("");
  const [tags, setTags] = useState("");
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [saving, setSaving] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    const payload: Record<string, string | number | boolean | null> = {};
    for (const field of module.fields) {
      const value = values[field.key];
      payload[field.key] = field.type === "number" || field.type === "rating" ? (value === "" ? 0 : Number(value)) : value;
    }
    const firstNumber = module.fields.find((field) => field.type === "number" || field.type === "rating");
    await addLifeRecord({
      module: module.id,
      kind,
      title: title.trim(),
      status,
      occurredOn,
      numericValue: firstNumber ? Number(values[firstNumber.key] || 0) : undefined,
      tags: tags.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean),
      note: note.trim(),
      payload,
    });
    setTitle(""); setNote(""); setTags(""); setValues(initial); setSaving(false); onSaved?.();
  };

  return (
    <form className="life-entry-form" onSubmit={submit}>
      <div className="life-form-heading"><span>快速新增</span><strong>{module.quickPrompts[0]}</strong></div>
      <label className="life-field life-field-wide"><span>标题</span><input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="写下具体内容" required /></label>
      <div className="life-form-grid">
        <label className="life-field"><span>类型</span><select value={kind} onChange={(event) => setKind(event.target.value)}>{module.kinds.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <label className="life-field"><span>状态</span><select value={status} onChange={(event) => setStatus(event.target.value)}>{module.statuses.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <label className="life-field"><span>日期</span><input type="date" value={occurredOn} onChange={(event) => setOccurredOn(event.target.value)} /></label>
        {module.fields.map((field) => (
          <label className={`life-field ${field.type === "textarea" ? "life-field-wide" : ""}`} key={field.key}>
            <span>{field.label}{field.unit ? ` · ${field.unit}` : ""}</span>
            {field.type === "select" ? (
              <select value={values[field.key]} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}>
                <option value="">请选择</option>{field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            ) : field.type === "rating" ? (
              <div className="life-rating-input">{[1,2,3,4,5].map((score) => <button type="button" className={Number(values[field.key]) >= score ? "active" : ""} onClick={() => setValues((current) => ({ ...current, [field.key]: String(score) }))} key={score}>★</button>)}</div>
            ) : field.type === "textarea" ? (
              <textarea value={values[field.key]} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} placeholder={field.placeholder} />
            ) : (
              <input type={field.type} value={values[field.key]} min={field.min} max={field.max} step={field.step} required={field.required} placeholder={field.placeholder} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} />
            )}
          </label>
        ))}
        <label className="life-field"><span>标签</span><input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="逗号分隔" /></label>
        <label className="life-field life-field-wide"><span>备注</span><textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="补充背景、感受或下一步" /></label>
      </div>
      <button className="life-primary" disabled={saving || !title.trim()}>{saving ? "正在保存…" : "保存记录"}</button>
    </form>
  );
}
