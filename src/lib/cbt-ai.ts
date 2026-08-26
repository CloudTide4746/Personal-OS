import type { CbtRecord } from "../types";
import { DISTORTION_LABELS, PROBLEM_TYPE_LABELS } from "./constants";

function value(value: unknown) {
  return value === undefined || value === null ? "" : String(value).trim();
}

export function buildCbtAiPrompt(record: CbtRecord) {
  const lines: string[] = [
    "以下是我今天完成的 CBT 自我治疗记录。请基于这些内容，帮我做进一步分析。",
    "",
    "---",
    "",
  ];
  const add = (label: string, content: unknown) => {
    const text = value(content);
    if (text) lines.push(`【${label}】${text}`, "");
  };

  const beforeMoods = [
    record.anxietyBefore && `焦虑 ${record.anxietyBefore}`,
    record.sadnessBefore && `难过 ${record.sadnessBefore}`,
    record.shameBefore && `羞耻 ${record.shameBefore}`,
    record.angerBefore && `愤怒 ${record.angerBefore}`,
  ].filter(Boolean);
  const afterMoods = [
    record.anxietyAfter && `焦虑 ${record.anxietyAfter}`,
    record.sadnessAfter && `难过 ${record.sadnessAfter}`,
    record.shameAfter && `羞耻 ${record.shameAfter}`,
    record.angerAfter && `愤怒 ${record.angerAfter}`,
  ].filter(Boolean);

  if (beforeMoods.length) lines.push(`【治疗前情绪】${beforeMoods.join("、")}`);
  if (afterMoods.length) lines.push(`【治疗后情绪】${afterMoods.join("、")}`);
  if (beforeMoods.length || afterMoods.length) lines.push("");

  add("具体事件", record.event);
  add("自动想法", record.autoThought);
  add("随后的行为", record.behavior);
  add("客观事实", record.fact);
  add("我的解释", record.interpretation);
  add("我的预测", record.prediction);
  add("被检查的想法", record.targetThought);
  add("支持的证据", record.evidenceFor);
  add("不支持的证据", record.evidenceAgainst);
  if (record.distortions?.length) {
    lines.push(
      `【涉及的思维错误】${record.distortions.map((key) => DISTORTION_LABELS[key] || key).join("、")}`,
      "",
    );
  }
  add("假如是朋友", record.friendView);
  add("能够确认", record.confirmed);
  add("被夸大的部分", record.exaggerated);
  add("更准确的说法", record.accurate);
  add("最小的第一步", record.actionMini);

  if (record.problemType) {
    lines.push(`【问题类型】${PROBLEM_TYPE_LABELS[record.problemType] || record.problemType}`);
    if (record.problemType === "solvable") {
      if (value(record.solvableWhat)) lines.push(`  具体问题：${value(record.solvableWhat)}`);
      if (value(record.solvablePlan)) lines.push(`  最小方案：${value(record.solvablePlan)}`);
    } else if (record.problemType === "pending" && value(record.pendingWhen)) {
      lines.push(`  处理时间：${value(record.pendingWhen)}`);
    }
    lines.push("");
  }

  if ([record.actionWhat, record.actionWhen, record.actionDuration, record.actionDone].some(value)) {
    lines.push("【行为处方】");
    if (value(record.actionWhat)) lines.push(`  做什么：${value(record.actionWhat)}`);
    if (value(record.actionWhen)) lines.push(`  何时做：${value(record.actionWhen)}`);
    if (value(record.actionDuration)) lines.push(`  做多久：${value(record.actionDuration)}`);
    if (value(record.actionDone)) lines.push(`  完成标准：${value(record.actionDone)}`);
    lines.push("");
  }

  add("行为实验", record.experiment);
  add("旧思维", record.oldThought);
  add("新思维", record.newThought);
  add("现实行动", record.actionToday);

  lines.push(
    "---",
    "",
    "请帮我分析：",
    "1. 我的自动想法中有哪些我没有意识到的深层假设？",
    "2. 我的平衡想法是否足够中性，有没有仍然在攻击自己或过度乐观？",
    "3. 我的行为处方是否足够小、足够具体？有没有更好的替代行为？",
    "4. 还有什么我没有注意到的角度？",
  );

  return lines.join("\n");
}

