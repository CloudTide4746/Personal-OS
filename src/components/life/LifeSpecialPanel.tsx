import { useEffect, useMemo, useState } from "react";
import { useAllLifeRecords, useLifeSetting, setLifeSetting } from "../../hooks/useLifeData";
import type { LifeModuleDefinition, LifeRecord } from "../../types/life";
import { HabitBoard } from "./HabitBoard";
import { FitnessWeekPlan } from "./FitnessWeekPlan";
import { lifeModuleMap } from "../../config/life-modules";

const money = (value: number) => new Intl.NumberFormat("zh-CN", { style:"currency", currency:"CNY", maximumFractionDigits:0 }).format(value);
const numberOf = (record: LifeRecord, key: string) => Number(record.payload[key] ?? 0);

function FinanceSummary({ records }: { records: LifeRecord[] }) {
  const month = new Date().toISOString().slice(0,7);
  const monthDate = new Date(`${month}-01T12:00:00`); monthDate.setMonth(monthDate.getMonth()-1); const previousMonth=monthDate.toISOString().slice(0,7);
  const current = records.filter((record) => record.occurredOn.startsWith(month));
  const previousExpense=records.filter((record)=>record.kind==="支出"&&record.occurredOn.startsWith(previousMonth)).reduce((sum,record)=>sum+numberOf(record,"amount"),0);
  const income = current.filter((record) => record.kind === "收入").reduce((sum, record) => sum + numberOf(record,"amount"),0);
  const expense = current.filter((record) => record.kind === "支出").reduce((sum, record) => sum + numberOf(record,"amount"),0);
  const savedBudget=useLifeSetting<number>("finance.monthlyBudget",0); const [budget,setBudget]=useState(savedBudget); useEffect(()=>setBudget(savedBudget),[savedBudget]);
  const categories = new Map<string, number>();
  current.filter((record) => record.kind === "支出").forEach((record) => { const name=String(record.payload.category || "其他"); categories.set(name,(categories.get(name)??0)+numberOf(record,"amount")); });
  const top = Array.from(categories).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const comparison=previousExpense?Math.round((expense-previousExpense)/previousExpense*100):null; const used=budget?Math.round(expense/budget*100):0;
  return <section className="life-special"><div className="life-special-heading"><span>MONTHLY CASHFLOW</span><h2>本月现金流</h2></div><div className="finance-summary"><div><span>收入</span><strong>{money(income)}</strong></div><div><span>支出</span><strong>{money(expense)}</strong></div><div><span>结余</span><strong className={income-expense<0?"negative":""}>{money(income-expense)}</strong></div><div><span>较上月支出</span><strong className={(comparison??0)>0?"negative":""}>{comparison===null?"—":`${comparison>0?"+":""}${comparison}%`}</strong></div></div><div className="finance-budget"><label>月度总预算 <input type="number" min="0" value={budget} onChange={e=>setBudget(Number(e.target.value))}/><span>元</span></label><button onClick={()=>setLifeSetting("finance.monthlyBudget",budget)}>保存预算</button><div><i><b style={{transform:`scaleX(${Math.min(used/100,1)})`}}/></i><span>{budget?`已使用 ${used}% · 剩余 ${money(budget-expense)}`:"设置预算后显示使用进度"}</span></div></div>{top.length>0&&<div className="life-bar-list">{top.map(([name,value])=><div key={name}><span>{name}</span><i><b style={{transform:`scaleX(${expense ? value/expense : 0})`}}/></i><strong>{money(value)}</strong></div>)}</div>}</section>;
}

function FitnessSummary({ records }: { records: LifeRecord[] }) {
  const weights=records.filter((record)=>numberOf(record,"weight")>0).sort((a,b)=>a.occurredOn.localeCompare(b.occurredOn));
  const recent=weights.slice(-7); const average=recent.length?recent.reduce((sum,r)=>sum+numberOf(r,"weight"),0)/recent.length:0;
  const profile=useLifeSetting<{height:number;target:number;dailyDeficit:number}>("fitness.profile",{height:170,target:65,dailyDeficit:500});
  const [draft,setDraft]=useState(profile); const latest=weights.at(-1); const current=latest?numberOf(latest,"weight"):0; const bmi=current&&profile.height?current/((profile.height/100)**2):0;
  useEffect(()=>setDraft(profile),[profile]);
  const start=weights[0]?numberOf(weights[0],"weight"):0; const progress=start&&current&&start!==profile.target?Math.max(0,Math.min(100,(start-current)/(start-profile.target)*100)):0;
  return <section className="life-special"><div className="life-special-heading"><span>SEVEN DAY TREND</span><h2>身体趋势</h2></div><div className="fitness-summary"><div><span>最近体重</span><strong>{current?`${current.toFixed(1)} kg`:"—"}</strong></div><div><span>7 日均线</span><strong>{average?`${average.toFixed(1)} kg`:"—"}</strong></div><div><span>BMI</span><strong>{bmi?bmi.toFixed(1):"—"}</strong></div><div><span>目标进度</span><strong>{progress.toFixed(0)}%</strong></div></div><div className="fitness-profile"><label>身高<input type="number" value={draft.height} onChange={e=>setDraft({...draft,height:Number(e.target.value)})}/><span>cm</span></label><label>目标体重<input type="number" value={draft.target} onChange={e=>setDraft({...draft,target:Number(e.target.value)})}/><span>kg</span></label><label>每日热量缺口<input type="number" value={draft.dailyDeficit} onChange={e=>setDraft({...draft,dailyDeficit:Number(e.target.value)})}/><span>kcal</span></label><button onClick={()=>setLifeSetting("fitness.profile",draft)}>保存目标</button></div><p className="life-disclaimer">BMI 和热量缺口仅作个人趋势记录，不替代医疗或营养专业意见。</p></section>;
}

function MediaShelf({ records }: { records: LifeRecord[] }) {
  const year=String(new Date().getFullYear()); const completed=records.filter(r=>r.status==="已完成"&&r.occurredOn.startsWith(year)); const rated=records.filter(r=>numberOf(r,"rating")>0); const average=rated.length?rated.reduce((sum,r)=>sum+numberOf(r,"rating"),0)/rated.length:0; const covers=records.filter(r=>r.payload.cover).slice(0,8);
  return <section className="life-special"><div className="life-special-heading"><span>CULTURE YEAR</span><h2>{year} 收藏统计</h2></div><div className="media-summary"><div><strong>{completed.length}</strong><span>今年完成</span></div><div><strong>{records.filter(r=>r.status==="进行中").length}</strong><span>正在进行</span></div><div><strong>{average?average.toFixed(1):"—"}</strong><span>平均星级</span></div><div><strong>{new Set(records.map(r=>r.kind)).size}</strong><span>内容类型</span></div></div>{covers.length>0&&<div className="media-shelf">{covers.map(record=><article key={record.id}><img src={String(record.payload.cover)} alt=""/><span>{record.title}</span></article>)}</div>}</section>;
}

function TodayBrief({ records }: { records: LifeRecord[] }) {
  const [search,setSearch]=useState("");
  const today=new Date().toISOString().slice(0,10); const todays=records.filter(r=>r.occurredOn===today&&!r.archivedAt); const pending=todays.filter(r=>!(/完成|成功|已记录|已入账/.test(r.status)));
  const groups=Array.from(new Map(todays.map(r=>[r.module,true])).keys());
  const results=search.trim()?records.filter(r=>!r.archivedAt&&`${r.title} ${r.note} ${r.tags.join(" ")} ${JSON.stringify(r.payload)}`.toLowerCase().includes(search.toLowerCase())).slice(0,10):[];
  return <section className="life-special today-brief"><div className="life-special-heading"><span>CROSS-MODULE BRIEF</span><h2>今天正在发生</h2></div><div className="today-brief-grid"><div><strong>{todays.length}</strong><span>今日记录</span></div><div><strong>{pending.length}</strong><span>仍待处理</span></div><div><strong>{groups.length}</strong><span>活跃领域</span></div></div><div className="today-feed">{todays.slice(0,6).map(r=><div key={r.id}><span>{r.kind}</span><strong>{r.title}</strong><small>{r.status}</small></div>)}{!todays.length&&<p>今天还没有生活记录。先写下最重要的一件事，或者从侧栏进入任意模块。</p>}</div><div className="global-life-search"><label><span>搜索全部生活数据</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="搜索记录、标签、商家、地点或备注"/></label>{search&&<div>{results.map(r=><a key={r.id} href={lifeModuleMap[r.module].path}><span>{lifeModuleMap[r.module].title}</span><strong>{r.title}</strong><small>{r.occurredOn}</small></a>)}{!results.length&&<p>没有找到匹配记录。</p>}</div>}</div></section>;
}

function InsightSummary({ records }: { records: LifeRecord[] }) {
  const month=new Date().toISOString().slice(0,7); const current=records.filter(r=>r.occurredOn.startsWith(month)); const byModule=new Map<string,number>(); current.forEach(r=>byModule.set(r.module,(byModule.get(r.module)??0)+1)); const ranking=Array.from(byModule).sort((a,b)=>b[1]-a[1]).slice(0,8);
  return <section className="life-special"><div className="life-special-heading"><span>MONTHLY SIGNALS</span><h2>本月生活切面</h2></div><div className="life-bar-list">{ranking.map(([name,value])=><div key={name}><span>{name}</span><i><b style={{transform:`scaleX(${value/Math.max(...ranking.map(x=>x[1]),1)})`}}/></i><strong>{value} 条</strong></div>)}</div>{!ranking.length&&<p className="life-disclaimer">积累记录后，这里会按模块显示本月生活投入结构。</p>}</section>;
}

const operationalRules: Partial<Record<LifeModuleDefinition["id"], { valueKey?:string; valueLabel?:string; unit?:string; dateKey?:string; dateLabel:string }>> = {
  schedule:{valueKey:"duration",valueLabel:"计划时长",unit:"分钟",dateKey:"occurredOn",dateLabel:"近期待办"},
  shopping:{valueKey:"price",valueLabel:"清单总额",unit:"元",dateKey:"expiry",dateLabel:"保质与保修"},
  meals:{valueKey:"calories",valueLabel:"热量记录",unit:"kcal",dateKey:"expiry",dateLabel:"临期食材"},
  travel:{valueKey:"budget",valueLabel:"旅行预算",unit:"元",dateKey:"endDate",dateLabel:"旅行节点"},
  learning:{valueKey:"duration",valueLabel:"学习投入",unit:"分钟",dateKey:"nextReview",dateLabel:"待复习"},
  home:{valueKey:"cost",valueLabel:"生活维护费用",unit:"元",dateKey:"dueDate",dateLabel:"维护到期"},
  relationships:{valueKey:"budget",valueLabel:"礼物预算",unit:"元",dateKey:"nextContact",dateLabel:"联系与纪念"},
  journal:{valueKey:"mood",valueLabel:"心情累计",unit:"星",dateKey:"reviewOn",dateLabel:"待回看决定"},
  digital:{valueKey:"price",valueLabel:"订阅与设备费用",unit:"元",dateKey:"renewOn",dateLabel:"即将续费"},
  pets:{valueKey:"cost",valueLabel:"护理费用",unit:"元",dateKey:"nextCare",dateLabel:"下次护理"},
};

function OperationalSummary({ module, records }: { module:LifeModuleDefinition; records:LifeRecord[] }) {
  const rule=operationalRules[module.id]; if(!rule)return null;
  const active=records.filter(r=>!r.archivedAt); const total=rule.valueKey?active.reduce((sum,r)=>sum+numberOf(r,rule.valueKey!),0):0;
  const statusCounts=module.statuses.map(option=>[option.label,active.filter(r=>r.status===option.value).length] as const).filter(([,count])=>count>0);
  const upcoming=active.map(record=>({record,date:String(rule.dateKey==="occurredOn"?record.occurredOn:record.payload[rule.dateKey!]||"")})).filter(item=>/^\d{4}-\d{2}-\d{2}/.test(item.date)).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,6);
  return <section className="life-special operational-summary"><div className="life-special-heading"><span>MODULE OPERATIONS</span><h2>{module.title}概况</h2></div><div className="operational-grid"><div className="operational-metric"><span>{rule.valueLabel}</span><strong>{total?total.toLocaleString("zh-CN"):"—"}<small>{total?rule.unit:""}</small></strong><p>基于当前未归档记录汇总</p></div><div><span className="operational-label">状态分布</span><div className="status-distribution">{statusCounts.map(([label,count])=><div key={label}><span>{label}</span><i><b style={{transform:`scaleX(${count/Math.max(active.length,1)})`}}/></i><strong>{count}</strong></div>)}{!statusCounts.length&&<p>暂无状态数据</p>}</div></div><div><span className="operational-label">{rule.dateLabel}</span><div className="upcoming-list">{upcoming.map(({record,date})=><div key={record.id}><time>{date.slice(5)}</time><span>{record.title}</span><small>{record.status}</small></div>)}{!upcoming.length&&<p>暂无临近日期</p>}</div></div></div></section>;
}

export function LifeSpecialPanel({ module, records }: { module: LifeModuleDefinition; records: LifeRecord[] }) {
  const all=useAllLifeRecords();
  return useMemo(()=>{
    if(module.id==="finance") return <FinanceSummary records={records}/>;
    if(module.id==="fitness") return <><FitnessSummary records={records}/><FitnessWeekPlan/></>;
    if(module.id==="habits") return <HabitBoard records={records}/>;
    if(module.id==="media") return <MediaShelf records={records}/>;
    if(module.id==="today") return <TodayBrief records={all}/>;
    if(module.id==="insights") return <InsightSummary records={all}/>;
    return <OperationalSummary module={module} records={records}/>;
  },[module.id,records,all]);
}
