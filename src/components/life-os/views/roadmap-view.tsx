"use client";

import { useMemo, useState } from "react";
import { useItems, useDomains } from "@/lib/hooks";
import { useLifeOS } from "@/store/life-os";
import { PageHeader } from "../layout";
import { Button } from "@/components/ui/button";
import { CalendarRange, ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { dateKey, shiftDay, roadmapWindow, roadmapSpan, boardGroup } from "@/lib/roadmap.mjs";

const statuses = [{ id:"inbox",title:"Inbox" },{ id:"active",title:"Active" },{ id:"snoozed",title:"Snoozed" },{ id:"done",title:"Done" }];
const priorityColors = ["bg-slate-600","bg-[#496f9b]","bg-[#a16e2d]","bg-[#963f50]","bg-[#6F0F15]"];
type Task = {id:string; title:string; type:string; status:string; priority:number; domainId?:string; startDate?:string; scheduledAt?:string; dueDate?:string; domain?:{name:string}; project?:{name:string}};
const displayDate = (key:string) => new Date(key+"T12:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"});
const todayKey = () => dateKey(new Date()) || new Date().toISOString().slice(0,10);
function moveAnchor(anchor:string, mode:string,direction:number){
  if(mode==="week") return shiftDay(anchor,7*direction);
  const d=new Date(anchor+"T00:00:00Z"); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth()+direction); return d.toISOString().slice(0,10);
}
export function RoadmapView() {
  const { openItemDetail,openItemEditor }=useLifeOS();
  const {data,error,isLoading}=useItems({type:"task,event,goal,milestone",status:"active,inbox,done,snoozed",limit:"500"});
  const {data:domains}=useDomains();
  return <RoadmapContent source={data?.items??[]} domains={domains?.domains??[]} error={!!error} isLoading={isLoading} onOpen={openItemDetail} onNew={()=>openItemEditor({type:"task"})}/>;
}
export function RoadmapContent({source,domains,error=false,isLoading=false,onOpen,onNew}:{source:Task[];domains:{id:string;name:string}[];error?:boolean;isLoading?:boolean;onOpen:(id:string)=>void;onNew:()=>void}) {
  const [mode,setMode]=useState<"week"|"month"|"board">("week");
  const [anchor,setAnchor]=useState(todayKey);
  const [domain,setDomain]=useState("");
  const [query,setQuery]=useState("");
  const [showDone,setShowDone]=useState(false);
  const today=todayKey();
  const tasks=useMemo(()=>source.filter(i=>(!domain||i.domainId===domain)&&(!query||i.title.toLowerCase().includes(query.toLowerCase()))),[source,domain,query]);
  const days=roadmapWindow(anchor,mode==="month"?"month":"week");
  const visible=tasks.filter(t=>mode==="board"||showDone||t.status!=="done");
  const entries=visible.map(t=>({task:t,span:roadmapSpan(t,days)})).filter(x=>x.span!==null).sort((a,b)=>a.span!.first-b.span!.first||b.task.priority-a.task.priority);
  const unscheduled=visible.filter(t=>!t.startDate&&!t.scheduledAt&&!t.dueDate);
  const invalid=visible.filter(t=>{const a=dateKey(t.startDate)||dateKey(t.scheduledAt),b=dateKey(t.dueDate);return a&&b&&a>b;});
  const overdue=tasks.filter(t=>{const due=dateKey(t.dueDate);return t.status!=="done"&&due!==null&&due<today;});
  const dueToday=tasks.filter(t=>t.status!=="done"&&dateKey(t.dueDate)===today);
  const label=mode==="month"?new Date(anchor+"T12:00:00Z").toLocaleDateString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"}):displayDate(days[0])+" – "+displayDate(days.at(-1)!);
  return <div className="space-y-5">
    <PageHeader title="Roadmap" subtitle="See what is coming, what is overdue and what needs a date." icon="CalendarRange" color="#6F0F15" actions={<Button onClick={onNew}><Plus className="size-4"/>New task</Button>}/>
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {[["Overdue",overdue.length],["Due today",dueToday.length],["Unscheduled",unscheduled.length]].map(([title,count])=><div className="rounded-xl border bg-card p-3 sm:p-4" key={title}><p className="text-xs text-muted-foreground">{title}</p><p className={title==="Overdue"?"text-xl font-bold text-rose-500":"text-xl font-bold"}>{count}</p></div>)}
    </div>
    <div className="rounded-xl border bg-card p-3 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {(["week","month","board"] as const).map(v=><Button key={v} size="sm" variant={mode===v?"default":"outline"} onClick={()=>setMode(v)} aria-pressed={mode===v} className={mode===v?"bg-[#6F0F15] text-white hover:bg-[#832228]":""}>{v==="board"?"Board":v==="week"?"Week":"Month"}</Button>)}
        {mode!=="board"&&<div className="flex items-center gap-1 sm:ml-auto"><Button size="icon" variant="ghost" aria-label="Previous period" onClick={()=>setAnchor(moveAnchor(anchor,mode,-1))}><ChevronLeft className="size-4"/></Button><Button size="sm" variant="outline" onClick={()=>setAnchor(today)}>Today</Button><Button size="icon" variant="ghost" aria-label="Next period" onClick={()=>setAnchor(moveAnchor(anchor,mode,1))}><ChevronRight className="size-4"/></Button><span className="text-sm font-medium">{label}</span></div>}
      </div>
      <div className="flex flex-wrap gap-2"><input className="min-w-40 flex-1 rounded-lg border bg-background px-3 py-2 text-sm" placeholder="Find a task or event" aria-label="Search roadmap" value={query} onChange={e=>setQuery(e.target.value)}/><select className="rounded-lg border bg-background px-2 py-2 text-sm" value={domain} aria-label="Filter by domain" onChange={e=>setDomain(e.target.value)}><option value="">All domains</option>{domains.map((d:{id:string;name:string})=><option key={d.id} value={d.id}>{d.name}</option>)}</select>{mode!=="board"&&<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showDone} onChange={e=>setShowDone(e.target.checked)}/> Show done</label>}</div>
    </div>
    {isLoading?<div role="status" className="p-6 text-muted-foreground">Loading roadmap…</div>:error?<p role="alert" className="rounded-xl border border-rose-500 p-4">Couldn't load tasks. Refresh to try again.</p>:mode==="board"?(
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statuses.map(s=>{const list=tasks.filter(t=>boardGroup(t.status)===s.id);return <section className="rounded-xl border bg-muted/30 p-3" key={s.id}><h2 className="mb-3 flex justify-between font-semibold text-sm">{s.title}<span className="text-muted-foreground">{list.length}</span></h2><div className="space-y-2">{list.length===0&&<p className="text-xs text-muted-foreground">No items</p>}{list.map(t=><button onClick={()=>onOpen(t.id)} key={t.id} className="w-full rounded-lg border bg-card p-3 text-left hover:border-rose-500/60"><div className="flex items-start gap-2"><span className={"mt-1.5 size-2 shrink-0 rounded-full "+(priorityColors[t.priority]||priorityColors[0])}/><span className="break-words font-medium text-sm">{t.title}</span></div><p className="mt-1 text-xs text-muted-foreground">{[t.domain?.name,t.project?.name,dateKey(t.dueDate)&&displayDate(dateKey(t.dueDate)!)].filter(Boolean).join(" · ")||"No deadline"}</p></button>)}</div></section>})}
      </div>
    ):<section className="rounded-xl border bg-card overflow-hidden">
      <div className="overflow-x-auto" tabIndex={0} aria-label="Scrollable task timeline">
        <div style={{minWidth:Math.max(620,190+days.length*34)}}>
          <div className="grid border-b bg-muted/40 text-[11px] text-muted-foreground" style={{gridTemplateColumns:"clamp(132px, 22vw, 190px) repeat("+days.length+", minmax(0,1fr))"}}><div className="sticky left-0 z-20 bg-card p-3 font-semibold">Task / milestone</div>{days.map(day=><div className={"p-2 text-center border-l "+(day===today?"bg-rose-500/15 text-rose-500 font-bold":"")} key={day} title={day}>{new Date(day+"T12:00:00Z").getUTCDate()}</div>)}</div>
          {entries.length===0&&<p className="p-6 text-sm text-muted-foreground">Nothing scheduled for this period.</p>}
          {entries.map(({task:t,span})=><div className="grid items-stretch border-b last:border-0 min-h-12" key={t.id} style={{gridTemplateColumns:"clamp(132px, 22vw, 190px) repeat("+days.length+", minmax(0,1fr))"}}><button className="sticky left-0 z-20 col-start-1 row-start-1 truncate bg-card p-3 text-left text-sm font-medium hover:text-rose-500" title={t.title} onClick={()=>onOpen(t.id)}>{t.title}</button>{days.map((day,i)=><div key={day} className={"border-l row-start-1 "+(day===today?"bg-rose-500/10":"")} style={{gridColumn:i+2}}/>)}<button aria-label={t.title+" timeline; open details"} title={t.title} onClick={()=>onOpen(t.id)} className={"row-start-1 z-10 self-center h-6 mx-0.5 rounded-md truncate px-1 text-xs font-medium text-white hover:brightness-125 "+(priorityColors[t.priority]||priorityColors[0])+(t.status==="done"?" opacity-50":"")} style={{gridColumn:(span!.first+2)+" / "+(span!.last+3)}}>{span!.last>span!.first?t.type:""}</button></div>)}
        </div>
      </div>
      <div className="flex items-center gap-3 p-3 text-xs text-muted-foreground"><CalendarRange size={13}/> Swipe horizontally on mobile. Click a task to edit its existing dates.</div>
    </section>}
    {mode!=="board"&&(unscheduled.length>0||invalid.length>0)&&<section className="rounded-xl border bg-card p-4"><h2 className="font-semibold">Needs a date</h2><p className="text-xs text-muted-foreground mb-3">Unscheduled or conflicting dates. Select a task to edit it.</p>{[...unscheduled,...invalid].map(t=><button className="block w-full text-left border-t py-2 text-sm hover:text-rose-500" key={t.id} onClick={()=>onOpen(t.id)}>{t.title}</button>)}</section>}
    {source.length===500&&<p className="text-xs text-muted-foreground">Showing the latest 500 matching LifeOS items.</p>}
  </div>;
}
