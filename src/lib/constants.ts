import type { DistortionKey, HardStartResistance, ProblemType } from "../types";

// ── Daily Principles ──
export const PRINCIPLES: string[] = [
  "今天只处理一个问题，不解决整个人生。",
  "最小的一步也比完美的计划更有价值。",
  "情绪没有完全消失也没关系，你已经停止了自我攻击。",
  "你现在不是补偿损失，而是在阻止损失扩大。",
  "游戏之后还能回来——这才是长期摆脱高刺激依赖的核心能力。",
  "身体移动比思想斗争有效。不要想，直接动。",
  "行为要具体、短小、可以验证。不能只停留在「我想通了」。",
  "第一版的任务不是优秀，而是暴露问题。暴露错误就是产出。",
  "面对不确定时，用低成本行动获取信息，而不是等到「想做」才开始。",
];

// ── Time-based Greetings ──
export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 6) return "🌙 夜深了";
  if (h < 9) return "🌅 早上好";
  if (h < 12) return "☀️ 上午好";
  if (h < 14) return "🕐 中午好";
  if (h < 18) return "👋 下午好";
  if (h < 22) return "🌆 晚上好";
  return "🌙 夜深了";
}

// ── CBT Distortion Labels ──
export const DISTORTION_LABELS: Record<DistortionKey, string> = {
  overgeneralization: "过度概括",
  mindreading: "读心术",
  catastrophizing: "灾难化",
  emotional_reasoning: "情绪推理",
  labeling: "贴标签",
  all_or_nothing: "全有或全无",
};

// ── Problem Type Labels ──
export const PROBLEM_TYPE_LABELS: Record<ProblemType, string> = {
  solvable: "可解决",
  pending: "待定",
  uncontrollable: "不可控",
};

// ── Hard Start Resistance Labels ──
export const RESISTANCE_LABELS: Record<HardStartResistance, { title: string; desc: string; hint: string }> = {
  unknown_step: {
    title: "不知道第一步做什么",
    desc: "任务太大，无法开始",
    hint: "把任务拆到不能再拆的最小单元。只定义第一个 5 分钟能完成的动作。",
  },
  fear_wrong: {
    title: "怕做错 / 做不好",
    desc: "完美主义阻碍启动",
    hint: "第一版的任务不是优秀，而是暴露问题。允许自己做烂版本。",
  },
  maybe_useless: {
    title: "不确定这件事有没有用",
    desc: "意义感缺失",
    hint: "改成 20 分钟实验。有用的证据和没用的证据都是产出。",
  },
  too_complex: {
    title: "太复杂 / 信息太多",
    desc: "认知负荷过高",
    hint: "只选一个维度切入。关掉所有参考资料，先写一句话描述你要什么。",
  },
  low_energy: {
    title: "能量低 / 不想动",
    desc: "生理或情绪状态不佳",
    hint: "先做身体切换：站起来、喝水、拉伸 2 分钟。身体动了，大脑会跟上来。",
  },
};

// ── Hard Start Experiment Templates ──
export const EXPERIMENT_TEMPLATES: string[] = [
  "用 20 分钟尝试 ______，看是否能推进哪怕一小步。",
  "做一个最小原型：只完成 ______，不要求完整。",
  "收集关于 ______ 的信息，目标是了解现状而非解决。",
  "写出 ______ 的第一个草稿，允许它很烂。",
];

// ── Hard Start Action Suggestions ──
export const ACTION_SUGGESTIONS: string[] = [
  "打开文件，写下第一句话",
  "搜索一个关键问题",
  "列出需要做的事情（不排序）",
  "画一个粗糙的框架图",
  "写出最困惑的一个点",
  "给未来的自己写一句话说明",
];

// ── Focus Recovery Body Activities ──
export const BODY_ACTIVITIES = [
  { key: "walk" as const, title: "散步", desc: "在室内或室外走一走，不设目的地", hint: "走的时候注意脚底的感觉和呼吸的节奏。" },
  { key: "stretch" as const, title: "拉伸", desc: "颈部、肩膀、背部、腰部的简单拉伸", hint: "每个动作保持 15-30 秒，不要用力过猛。" },
  { key: "wash" as const, title: "洗脸 / 洗澡", desc: "用冷水洗脸或快速冲个澡", hint: "冷水的刺激最能让人清醒。" },
  { key: "exercise" as const, title: "俯卧撑 / 深蹲", desc: "做几组简单的自重训练", hint: "做到微微出汗就停，目的是激活身体而非消耗。" },
  { key: "tidy" as const, title: "收拾桌面", desc: "整理工作台，把杂物归位", hint: "物理空间的秩序感会反过来影响心理状态。" },
];

// ── Game-to-Study Phase Labels ──
export const GTS_PHASE_LABELS = ["退出", "降刺激", "重建控制", "低难度学习", "正常学习"];

// ── Focus Recovery Phase Labels ──
export const RECOVERY_PHASE_LABELS = ["断点", "离开屏幕", "身体接管", "静态降温", "检查恢复"];

// ── Hard Start Phase Labels ──
export const HARDSTART_PHASE_LABELS = ["关刺激", "验证用途", "找阻力", "改实验", "定义动作", "允许烂版", "启动"];

// ── Weekly day names ──
export const WEEKDAY_NAMES = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

// ── Record limit ──
export const RECORD_LIMIT = 500;
