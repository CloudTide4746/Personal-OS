import { useState, type CSSProperties } from "react";
import { addLifeRecord, deleteLifeRecord, todayKey, updateLifeRecord } from "../../lib/life-data";
import { setLifeSetting, useLifeSetting } from "../../hooks/useLifeData";
import type { LifeRecord } from "../../types/life";

interface HabitDefinition { id:string; title:string; method:"勾选"|"计数"|"数值"; target:number; unit:string; color:string }
const colors=["#4a6956","#8a5f36","#4f5c87","#984f3d","#39717a"];

export function HabitBoard({ records }: { records: LifeRecord[] }) {
  const habits=useLifeSetting<HabitDefinition[]>("habits.definitions",[]);
  const [title,setTitle]=useState(""); const [method,setMethod]=useState<HabitDefinition["method"]>("勾选"); const [target,setTarget]=useState(1); const [unit,setUnit]=useState("次");
  const today=todayKey();
  const save=(next:HabitDefinition[])=>setLifeSetting("habits.definitions",next);
  const add=()=>{if(!title.trim())return;save([...habits,{id:crypto.randomUUID(),title:title.trim(),method,target:Math.max(1,target),unit,color:colors[habits.length%colors.length]}]);setTitle("");};
  const setValue=async(habit:HabitDefinition,value:number)=>{
    const existing=records.find(record=>record.occurredOn===today&&record.payload.habitId===habit.id);
    if(value<=0&&existing?.id){await deleteLifeRecord(existing.id);return;}
    const changes={status:value>=habit.target?"已完成":"部分完成",numericValue:value,payload:{habitId:habit.id,value,unit:habit.unit,target:habit.target,method:habit.method}};
    if(existing?.id) await updateLifeRecord(existing.id,changes); else await addLifeRecord({module:"habits",kind:`${habit.method}习惯`,title:habit.title,status:changes.status,occurredOn:today,numericValue:value,tags:[],note:"",payload:changes.payload});
  };
  return <section className="life-special habit-board"><div className="life-special-heading"><span>HABIT DEFINITIONS</span><h2>今日习惯板</h2></div>
    <div className="habit-create"><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="新增习惯名称"/><select value={method} onChange={e=>setMethod(e.target.value as HabitDefinition["method"])}><option>勾选</option><option>计数</option><option>数值</option></select>{method!=="勾选"&&<><input type="number" min="1" value={target} onChange={e=>setTarget(Number(e.target.value))}/><input value={unit} onChange={e=>setUnit(e.target.value)} placeholder="单位"/></>}<button onClick={add}>新增习惯</button></div>
    <div className="habit-list">{habits.map(habit=>{const record=records.find(item=>item.occurredOn===today&&item.payload.habitId===habit.id);const value=record?.numericValue??0;return <article key={habit.id} style={{"--habit-color":habit.color} as CSSProperties}><i/><div><strong>{habit.title}</strong><span>{habit.method} · 目标 {habit.target}{habit.unit}</span></div>{habit.method==="勾选"?<button className={value?"checked":""} onClick={()=>setValue(habit,value?0:1)}>{value?"已完成":"完成"}</button>:<div className="habit-counter"><button onClick={()=>setValue(habit,Math.max(0,value-1))}>−</button><strong>{value}<small>{habit.unit}</small></strong><button onClick={()=>setValue(habit,value+1)}>＋</button></div>}<button className="habit-delete" onClick={()=>window.confirm(`删除习惯“${habit.title}”？历史记录会保留。`)&&save(habits.filter(item=>item.id!==habit.id))}>删除</button></article>})}{!habits.length&&<p>还没有自定义习惯。先创建一个最值得坚持的小动作。</p>}</div>
  </section>;
}
