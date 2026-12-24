"use client";
import { useState } from "react";
import { RoadmapContent } from "@/components/life-os/views/roadmap-view";
import { dateKey, shiftDay } from "@/lib/roadmap.mjs";
import { useTheme } from "next-themes";
import { DayHero, HabitConstellation } from "@/components/life-os/views/dashboard-view";
import { SectionCard, StatPill } from "@/components/life-os/layout";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/life-os/icon";

type Sample = {id:string;title:string;hour:number;minute:number;color:string};
const initial: Sample[] = [
 {id:"a",title:"Morning study",hour:9,minute:0,color:"#b37895"},
 {id:"b",title:"Review questions",hour:11,minute:30,color:"#7d93bc"},
 {id:"c",title:"Lunch break",hour:13,minute:0,color:"#ce995d"},
 {id:"d",title:"Deep work",hour:15,minute:0,color:"#a67cba"},
 {id:"e",title:"Workout",hour:18,minute:0,color:"#6caa9c"}
];
export default function DesignDemo() {
 const {resolvedTheme,setTheme}=useTheme();
 const [view,setView]=useState<"agenda"|"focus"|"study"|"habits"|"roadmap">("agenda");
 const [blocks,setBlocks]=useState(initial);
 const [selected,setSelected]=useState<string|null>(null);
 const [done,setDone]=useState<string[]>([]);
 const tasks=["Review a course","Practice QCMs","Plan tomorrow"];
 const today=dateKey(new Date())||new Date().toISOString().slice(0,10);
 const sampleRoadmap=[{id:"r1",title:"Review a course",type:"task",status:"active",priority:3,startDate:today,dueDate:shiftDay(today,1),domainId:"study"},{id:"r2",title:"Practice QCMs",type:"task",status:"active",priority:2,dueDate:today,domainId:"study"},{id:"r3",title:"Plan tomorrow",type:"task",status:"inbox",priority:1,domainId:"life"},{id:"r4",title:"Weekly review",type:"milestone",status:"done",priority:2,dueDate:shiftDay(today,-1),domainId:"life"}];
 const move=(id:string, mins:number)=>setBlocks(prev=>prev.map(b=>{if(b.id!==id)return b;const next=Math.min(1439,Math.max(0,b.hour*60+b.minute+mins));return {...b,hour:Math.floor(next/60),minute:next%60};}));
 return <div className="life-shell min-h-screen bg-background"><div className="mx-auto max-w-6xl px-4 py-5 sm:px-8">
  <header className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2"><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#6f0f15] text-white"><Icon name="Brain" className="h-5 w-5"/></span><strong className="text-lg">LifeOS</strong></div><p className="mt-2 text-xs text-muted-foreground">Design preview · illustrative data only</p></div><Button variant="outline" onClick={()=>setTheme(resolvedTheme==="dark"?"light":"dark")}>Toggle light/dark</Button></header>
  <div className="space-y-4">
   <DayHero due={tasks.length-done.length} overdue={0} completed={done.length} name="you" onNavigate={setView}/>
   <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[{label:"Tasks remaining",value:tasks.length-done.length,icon:"CheckSquare",color:"#b37895"},{label:"Focus goal",value:"2 h",icon:"Zap",color:"#ce995d"},{label:"Time blocks",value:blocks.length,icon:"CalendarRange",color:"#7d93bc"},{label:"Habits",value:"3",icon:"Repeat",color:"#6caa9c"}].map(v=><StatPill key={v.label} {...v}/>)}</div>
   <div className="flex flex-wrap gap-2">{(["agenda","study","focus","habits","roadmap"] as const).map(v=><Button size="sm" key={v} variant={view===v?"default":"outline"} onClick={()=>setView(v)} className="capitalize">{v}</Button>)}</div>
   {view==="roadmap"&&<><RoadmapContent source={sampleRoadmap} domains={[{id:"study",name:"Study"},{id:"life",name:"Life"}]} onOpen={id=>setSelected(id)} onNew={()=>setSelected("new")}/>{selected&&<p className="text-sm text-muted-foreground">Preview selection: {sampleRoadmap.find(t=>t.id===selected)?.title||"New task"}</p>}</>}
   {view==="agenda"&&<SectionCard title="Your day" icon="CalendarRange"><div className="overflow-x-auto pb-2"><div className="flex min-w-max gap-2">{Array.from({length:15},(_,i)=>i+7).map(hour=><div key={hour} className="life-time-slot" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const id=e.dataTransfer.getData("text/plain");setBlocks(prev=>prev.map(b=>b.id===id?{...b,hour,minute:0}:b));}}><p className="mb-2 text-xs text-muted-foreground">{String(hour).padStart(2,"0")}:00</p>{blocks.filter(b=>b.hour===hour).map(b=><div key={b.id} draggable onDragStart={e=>e.dataTransfer.setData("text/plain",b.id)} className="life-time-block" style={{borderLeftColor:b.color}}><button className="text-left text-xs font-semibold" onClick={()=>setSelected(b.id)}>{b.title}</button><p className="mt-1 text-[10px] text-muted-foreground">{b.hour}:{String(b.minute).padStart(2,"0")}</p><div className="mt-2 flex gap-1">{[-30,30].map(n=><button key={n} onClick={()=>move(b.id,n)} aria-label={"Move "+b.title+" "+n+" minutes"} className="rounded border px-1 text-xs">{n>0?"+30":"−30"}</button>)}</div></div>)}</div>)}</div></div>{selected&&<p className="mt-2 text-sm">Selected: {blocks.find(b=>b.id===selected)?.title}</p>}<p className="mt-2 text-xs text-muted-foreground">Drag a block or use the 30-minute buttons. Changes are local examples only.</p></SectionCard>}
   {view==="study"&&<SectionCard title="Study priorities" icon="BookOpen">{tasks.map(t=><label key={t} className="flex cursor-pointer items-center gap-3 border-b py-3 text-sm last:border-0"><input type="checkbox" checked={done.includes(t)} onChange={()=>setDone(p=>p.includes(t)?p.filter(x=>x!==t):[...p,t])}/>{t}</label>)}</SectionCard>}
   {view==="focus"&&<SectionCard title="Focus" icon="Zap"><p className="text-4xl font-semibold tabular-nums">25:00</p><p className="mt-1 text-sm text-muted-foreground">Existing focus timer remains available in the signed-in app.</p></SectionCard>}
   <HabitConstellation habits={[{id:"1",title:"Study",doneThisWeek:4},{id:"2",title:"Read",doneThisWeek:3},{id:"3",title:"Exercise",doneThisWeek:2}]} onViewHabits={()=>setView("habits")}/>
   {view==="habits"&&<SectionCard title="Weekly habit summary" icon="Repeat"><p className="text-sm">9 logged completions across three sample habits.</p></SectionCard>}
   <SectionCard title="Savings goal example" icon="Wallet"><div className="flex items-center gap-4 rounded-2xl bg-muted/40 p-3"><div className="relative grid h-24 w-20 shrink-0 place-items-center overflow-hidden rounded-b-2xl rounded-t-lg border-2 border-emerald-600/40 bg-emerald-500/5"><div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-emerald-600/80 to-emerald-400/60"/><span className="relative rounded-full bg-card px-2 py-1 text-xs font-bold">50%</span></div><div><strong>Example savings</strong><p className="text-sm text-muted-foreground">500 / 1,000 MAD</p></div></div></SectionCard>
  </div>
 </div></div>;
}
