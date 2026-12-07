"use client";

import { useState } from 'react';
import { useItems, useUpdateItem } from '@/lib/hooks';
import { useLifeOS } from '@/store/life-os';
import { addDays, buildBriefing, forecastBalance, parseCapture, studySchedule } from '@/lib/intelligence';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SectionCard } from './layout';

const money = (n:number)=>`${n.toLocaleString('en-GB',{maximumFractionDigits:2})} MAD`;
export function IntelligencePanel() {
  const {data,isLoading,isError}=useItems({type:'task,event',status:'active',limit:'500'});
  const finance=useItems({type:'finance',status:'active,done',limit:'500'});
  const {openItemEditor,openItemDetail}=useLifeOS();
  const update=useUpdateItem();
  const [input,setInput]=useState('');
  const [preview,setPreview]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  const items=data?.items||[];
  const briefing=buildBriefing(items,today);
  const forecast=forecastBalance(finance.data?.items||[],today,addDays(today,30));
  const schedule=studySchedule(items,today);
  const draft=parseCapture(input,today);
  async function applySchedule(){
    setBusy(true);setMessage('');let completed=0;
    try {for(const change of schedule){const item=items.find(i=>i.id===change.id);if(!item)continue;const fields:Record<string,string>={};for(const key of ['dueDate','scheduledAt','startDate']){if(item[key]) fields[key]=`${change.date}${item[key].slice(10) || 'T12:00:00.000Z'}`;}await update.mutateAsync({id:change.id,...fields});completed++;}setPreview(false);setMessage(`${completed} study sessions rescheduled.`);}catch{setMessage(`${completed} sessions updated. Some changes failed; review the refreshed plan.`);}finally{setBusy(false);}
  }
  if(isLoading||finance.isLoading)return <div className="skeleton h-36 rounded-2xl"/>;
  if(isError)return <SectionCard title="LifeOS Intelligence">Unable to load your briefing.</SectionCard>;
  return <SectionCard title="LifeOS Intelligence" icon="Sparkles" className="bg-gradient-to-br from-emerald-500/5 to-transparent">
    <div className="grid gap-3 sm:grid-cols-3">
      <div className="rounded-xl bg-muted/50 p-3"><span className="text-xs text-muted-foreground">Study sessions due</span><p className="text-2xl font-semibold">{briefing.study.length}</p><span className="text-xs">{schedule.length} need rescheduling</span></div>
      <div className="rounded-xl bg-muted/50 p-3"><span className="text-xs text-muted-foreground">Appointments today</span><p className="text-2xl font-semibold">{briefing.events.length}</p>{briefing.events.slice(0,2).map(i=><button className="block text-left text-xs underline" key={i.id} onClick={()=>openItemDetail(i.id)}>{i.title}</button>)}</div>
      <div className="rounded-xl bg-muted/50 p-3"><span className="text-xs text-muted-foreground">30-day cash projection</span><p className="text-xl font-semibold">{finance.isError?'Unavailable':money(forecast.projected)}</p><span className="text-xs">Known scheduled payments only</span></div>
    </div>
    <p className="mt-3 text-sm">{briefing.overdue.length} overdue tasks · {briefing.today.length} other tasks today</p>
    {!!schedule.length&&<div className="mt-3"><Button size="sm" variant="outline" onClick={()=>setPreview(!preview)}>Preview study catch-up plan</Button>{preview&&<div className="mt-2 space-y-2">{schedule.map(s=><p className="text-xs" key={s.id}>{items.find(i=>i.id===s.id)?.title} → {s.date}</p>)}<Button size="sm" disabled={busy} onClick={applySchedule}>{busy?'Updating…':'Apply this plan'}</Button></div>}</div>}
    {message&&<p role="status" className="mt-2 text-xs">{message}</p>}
    <form className="mt-4 flex flex-col gap-2 sm:flex-row" onSubmit={e=>{e.preventDefault();if(draft)openItemEditor(draft);else if(input.trim())openItemEditor({type:'note',title:input.trim(),status:'inbox'});}}><Input value={input} onChange={e=>setInput(e.target.value)} placeholder="Spent 8.75 MAD on gaming" aria-label="Quick capture"/><Button disabled={!input.trim()} type="submit">Review {draft?'expense / income':'note'}</Button></form>
  </SectionCard>;
}
