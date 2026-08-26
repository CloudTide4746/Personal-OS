import { useEffect, useState } from "react";
import { setLifeSetting, useLifeSetting } from "../../hooks/useLifeData";

const days=["周一","周二","周三","周四","周五","周六","周日"];
export function FitnessWeekPlan(){
  const saved=useLifeSetting<Record<string,string>>("fitness.weekPlan",Object.fromEntries(days.map(day=>[day,"休息 / 灵活安排"])));
  const [plan,setPlan]=useState(saved);
  useEffect(()=>setPlan(saved),[saved]);
  return <section className="life-special week-plan"><div className="life-special-heading"><span>CUSTOM WEEK PLAN</span><h2>自定义周计划</h2></div><div className="week-plan-grid">{days.map(day=><label key={day}><span>{day}</span><input value={plan[day]??""} onChange={e=>setPlan({...plan,[day]:e.target.value})} placeholder="力量 / 有氧 / 拉伸 / 休息"/></label>)}</div><button className="life-secondary" onClick={()=>setLifeSetting("fitness.weekPlan",plan)}>保存周计划</button></section>;
}
