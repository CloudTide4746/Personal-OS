import { useRef, useState } from "react";
import { exportAllData } from "../../lib/export-data";
import { importWorkbenchBackup } from "../../lib/life-data";
import { useLifeSetting, setLifeSetting } from "../../hooks/useLifeData";

export function BackupCenter() {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [mode, setMode] = useState<"merge" | "replace">("merge");
  const lastBackup = useLifeSetting<string | null>("backup.lastSuccess", null);
  const frequency = useLifeSetting<string>("backup.frequency", "每周");
  const retention = useLifeSetting<number>("backup.retention", 8);
  const runExport = async () => {
    setBusy(true); const count = await exportAllData(); const now = new Date().toISOString(); await setLifeSetting("backup.lastSuccess", now); setBusy(false);
    window.alert(`备份已生成，共 ${count} 条记录。请把文件保存到安全位置。`);
  };
  const runImport = async (file?: File) => {
    if (!file) return;
    if (mode === "replace" && !window.confirm("覆盖恢复会先清空当前数据。确定已经保存了当前备份并继续吗？")) return;
    setBusy(true);
    try { const count = await importWorkbenchBackup(file, mode); window.alert(`恢复完成，共处理 ${count} 条记录。`); }
    catch (error) { window.alert(error instanceof Error ? error.message : "恢复失败，当前数据未被修改"); }
    finally { setBusy(false); if (input.current) input.current.value = ""; }
  };
  return <section className="backup-center">
    <div className="backup-health"><span>备份健康状态</span><strong>{lastBackup ? "已有可用备份" : "建议立即备份"}</strong><p>{lastBackup ? `最近成功：${new Date(lastBackup).toLocaleString("zh-CN")}` : "还没有生成过完整备份。长期数据值得拥有第二份副本。"}</p></div>
    <div className="backup-policy"><label>备份提醒频率<select value={frequency} onChange={(event) => setLifeSetting("backup.frequency", event.target.value)}><option>每天</option><option>每周</option><option>每月</option><option>关闭</option></select></label><label>建议保留份数<input type="number" min="1" max="52" value={retention} onChange={(event) => setLifeSetting("backup.retention", Number(event.target.value))}/></label><p>浏览器不能未经授权静默写入任意目录；系统保存策略并提醒，你确认后下载备份文件。</p></div>
    <div className="backup-actions-grid">
      <div><span>01 · EXPORT</span><h3>完整导出</h3><p>导出旧功能与所有新增生活模块的数据、设置和数据库版本。</p><button className="life-primary" disabled={busy} onClick={runExport}>{busy ? "处理中…" : "创建完整备份"}</button></div>
      <div><span>02 · RESTORE</span><h3>恢复数据</h3><p>合并保留当前数据；覆盖会先清空当前数据库，请谨慎使用。</p><select value={mode} onChange={(event) => setMode(event.target.value as "merge" | "replace")}><option value="merge">合并恢复</option><option value="replace">覆盖恢复</option></select><input ref={input} type="file" accept="application/json,.json" onChange={(event) => runImport(event.target.files?.[0])} /></div>
      <div><span>03 · PRACTICE</span><h3>恢复演练</h3><p>定期用合并模式导入测试文件，确认备份能被识别。恢复前始终先创建新备份。</p><button className="life-secondary" onClick={() => setLifeSetting("backup.lastDrill", new Date().toISOString())}>记录本次演练</button></div>
    </div>
  </section>;
}
