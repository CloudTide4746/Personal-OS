import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import { db } from "../../lib/db";
import { buildCbtAiPrompt } from "../../lib/cbt-ai";
import { useUIStore } from "../../stores/uiStore";
import type { CbtRecord } from "../../types";

function inlineMarkdown(text: string): ReactNode[] {
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|~~[^~]+~~)/g);
  return parts.filter(Boolean).map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`")) return <code key={index}>{part.slice(1, -1)}</code>;
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={index}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("*") && part.endsWith("*")) return <em key={index}>{part.slice(1, -1)}</em>;
    if (part.startsWith("~~") && part.endsWith("~~")) return <del key={index}>{part.slice(2, -2)}</del>;
    return <Fragment key={index}>{part}</Fragment>;
  });
}

function MarkdownPreview({ source }: { source: string }) {
  const lines = source.split(/\r?\n/);
  const nodes: ReactNode[] = [];
  let codeLines: string[] | null = null;
  let list: { ordered: boolean; items: string[] } | null = null;

  const flushList = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    nodes.push(<Tag key={`list-${nodes.length}`}>{list.items.map((item, i) => <li key={i}>{inlineMarkdown(item)}</li>)}</Tag>);
    list = null;
  };

  lines.forEach((line, index) => {
    if (line.trim().startsWith("```")) {
      flushList();
      if (codeLines) {
        nodes.push(<pre key={`code-${index}`}><code>{codeLines.join("\n")}</code></pre>);
        codeLines = null;
      } else {
        codeLines = [];
      }
      return;
    }
    if (codeLines) {
      codeLines.push(line);
      return;
    }

    const ordered = line.match(/^\d+\.\s+(.+)/);
    const unordered = line.match(/^[-*+]\s+(.+)/);
    if (ordered || unordered) {
      const isOrdered = Boolean(ordered);
      if (list && list.ordered !== isOrdered) flushList();
      list ??= { ordered: isOrdered, items: [] };
      list.items.push((ordered || unordered)![1]);
      return;
    }
    flushList();

    if (!line.trim()) return;
    if (/^---+$/.test(line.trim())) {
      nodes.push(<hr key={index} />);
    } else if (line.startsWith("### ")) {
      nodes.push(<h3 key={index}>{inlineMarkdown(line.slice(4))}</h3>);
    } else if (line.startsWith("## ")) {
      nodes.push(<h2 key={index}>{inlineMarkdown(line.slice(3))}</h2>);
    } else if (line.startsWith("# ")) {
      nodes.push(<h1 key={index}>{inlineMarkdown(line.slice(2))}</h1>);
    } else if (line.startsWith(">")) {
      nodes.push(<blockquote key={index}>{inlineMarkdown(line.replace(/^>\s?/, ""))}</blockquote>);
    } else {
      nodes.push(<p key={index}>{inlineMarkdown(line)}</p>);
    }
  });
  flushList();
  const remainingCodeLines = codeLines as string[] | null;
  if (remainingCodeLines) nodes.push(<pre key="code-last"><code>{remainingCodeLines.join("\n")}</code></pre>);
  return <div className="cbt-ai-markdown">{nodes}</div>;
}

async function writeClipboard(text: string) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }
}

export function CbtAiWorkspace({ record }: { record: CbtRecord }) {
  const [note, setNote] = useState(record.aiNote || "");
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved">("idle");
  // 默认：有内容时收起编辑区；无内容时展开等待粘贴
  const [editing, setEditing] = useState(!record.aiNote);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useUIStore((state) => state.showToast);

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    const next = record.aiNote || "";
    setNote(next);
    setEditing(!next);
    setSaveState("idle");
  }, [record.id, record.legacyId, record.aiNote]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const saveNote = (nextNote: string) => {
    setNote(nextNote);
    setSaveState("saving");
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      if (record.id !== undefined) await db.cbtRecords.update(record.id, { aiNote: nextNote, updatedAt: new Date() });
      else await db.cbtRecords.where("legacyId").equals(record.legacyId).modify({ aiNote: nextNote, updatedAt: new Date() });
      setSaveState("saved");
      timerRef.current = setTimeout(() => setSaveState("idle"), 1800);
    }, 800);
  };

  return (
    <section className="cbt-ai-workspace" aria-label="ChatGPT 分析与 AI 笔记">
      <div className="cbt-ai-copy">
        <div>
          <span className="cbt-ai-kicker">交给 ChatGPT 分析</span>
          <p>复制完整 CBT 记录和分析问题，直接粘贴到 ChatGPT。</p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await writeClipboard(buildCbtAiPrompt(record));
            showToast("已复制到剪贴板，可直接粘贴给 ChatGPT");
          }}
        >
          一键复制给 ChatGPT
        </button>
      </div>

      <div className="cbt-ai-notes">
        <div className="cbt-ai-notes-header">
          <div>
            <span className="cbt-ai-kicker">ChatGPT 回复</span>
            <h3>AI Markdown 笔记</h3>
          </div>
          <div className="cbt-ai-notes-actions">
            <span className={`cbt-ai-save-state ${saveState}`}>
              {saveState === "saving" ? "保存中…" : saveState === "saved" ? "✓ 已保存" : ""}
            </span>
            <button
              type="button"
              className="cbt-ai-edit-toggle"
              onClick={() => setEditing((v) => !v)}
            >
              {editing ? "收起" : "编辑"}
            </button>
          </div>
        </div>

        {/* 主要区域：渲染好的 Markdown */}
        <div className="cbt-ai-preview-main" aria-live="polite">
          {note.trim()
            ? <MarkdownPreview source={note} />
            : <p className="cbt-ai-empty">还没有 AI 回复。复制上方内容给 ChatGPT，再把回复粘贴回来。</p>}
        </div>

        {/* 次要区域：编辑 textarea（可折叠） */}
        {editing && (
          <div className="cbt-ai-editor-secondary">
            <label>
              <span>粘贴或编辑 Markdown</span>
              <textarea
                value={note}
                onChange={(event) => saveNote(event.target.value)}
                placeholder="把 ChatGPT 的回复粘贴到这里，内容会自动保存……"
              />
            </label>
          </div>
        )}
      </div>
    </section>
  );
}
