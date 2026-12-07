"use client";
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SectionCard } from './layout';
import { parseMetrics, summarizeMetrics, type Metrics } from '@/lib/metrics';

function Snapshot({snapshot}:{snapshot:Metrics}){
 const summary=summarizeMetrics(snapshot);
 const labels:Record<string,string>={due:'Cards due',total:'Total cards',reviewedToday:'Reviewed today',steps:'Steps',sleepMinutes:'Sleep (min)',weightKg:'Weight (kg)',totalMinutes:'Screen time (min)',studyMinutes:'Study (min)',gamingMinutes:'Gaming (min)',socialMinutes:'Social (min)',otherMinutes:'Other (min)'};
 return <div><div className="grid grid-cols-2 gap-2">{Object.entries(summary).map(([key,value])=><div key={key} className="rounded-xl bg-muted/50 p-2"><span className="text-xs text-muted-foreground">{labels[key]}</span><strong className="block text-base">{value.toLocaleString()}</strong></div>)}</div>
 {snapshot.source==='anki'&&<div className="mt-2 max-h-40 overflow-y-auto">{snapshot.decks.map((d,i)=><div className="flex justify-between gap-2 border-b py-2 text-xs" key={`${d.name}-${i}`}><span>{d.name}</span><span>{d.new+d.learning+d.review} due / {d.total}</span></div>)}</div>}
 {snapshot.source==='screen'&&<div className="mt-2 max-h-40 overflow-y-auto">{[...snapshot.apps].sort((a,b)=>b.seconds-a.seconds).map((a,i)=><div key={`${a.name}-${i}`} className="flex justify-between gap-2 border-b py-2 text-xs"><span>{a.name} · {a.category}</span><span>{Math.round(a.seconds/60)} min</span></div>)}</div>}
 </div>;
}
export function PersonalMetrics(){
 const query=useQuery({queryKey:['personal-metrics'],queryFn:async()=>{const response=await fetch('/api/metrics');if(!response.ok)throw new Error('Unable to load metrics.');return await response.json() as {snapshots:Metrics[]};}});
 const [preview,setPreview]=useState<Metrics[]>([]);const [message,setMessage]=useState('');const [pending,setPending]=useState(false);
 const snapshots=query.data?.snapshots||[];
 const groups=[{source:'anki',label:'Anki'},{source:'health',label:'Health'},{source:'screen',label:'Screen time'}] as const;
 async function save(){setPending(true);try{const res=await fetch('/api/metrics',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(preview)});const result=await res.json();if(!res.ok)throw new Error(result.error||'Save failed.');setMessage(`${result.saved} daily snapshots imported.`);setPreview([]);await query.refetch();}catch(e){setMessage(e instanceof Error?e.message:'Save failed.');}finally{setPending(false);}}
 return <SectionCard title="Personal metrics" icon="Activity">
 <p className="mb-3 text-xs text-muted-foreground">Import read-only snapshots from your devices. No card contents or credentials are imported.</p>
 <div className="grid gap-3 lg:grid-cols-3">{groups.map(g=>{const snapshot=snapshots.find(s=>s.source===g.source);return <div key={g.source} className="rounded-xl border p-3"><p className="text-sm font-semibold">{g.label}</p>{snapshot?<><p className="mb-2 text-xs text-muted-foreground">Last snapshot: {snapshot.date}</p><Snapshot snapshot={snapshot}/></>:<p className="mt-2 text-xs text-muted-foreground">No data imported yet.</p>}</div>;})}</div>
 {query.isError&&<p className="mt-2 text-xs">Metrics could not be loaded. Check your session.</p>}
 <div className="mt-3 flex flex-wrap gap-2"><a href="/integrations/anki-export.py" download className="rounded-lg border px-3 py-2 text-xs hover:bg-muted">Download Anki exporter</a><a href="/integrations/lifeos-companion.apk" download className="rounded-lg border px-3 py-2 text-xs hover:bg-muted">Android companion (14+)</a><Input type="file" className="max-w-sm" accept=".json,application/json" aria-label="Import metrics snapshot" disabled={pending} onChange={async e=>{const f=e.target.files?.[0];e.currentTarget.value='';setPreview([]);setMessage('');if(!f)return;try{if(f.size>1000000)throw new Error('File too large.');const raw=JSON.parse(await f.text());const list=Array.isArray(raw)?raw:[raw];if(!list.length||list.length>100)throw new Error('Provide 1–100 daily snapshots.');setPreview(list.map(parseMetrics));}catch(err){setMessage(err instanceof Error?err.message:'Invalid file.');}}}/></div>
 {preview.length>0&&<div className="mt-3 rounded-xl border p-3"><p className="text-sm font-medium">Review {preview.length} snapshots before importing</p><p className="text-xs text-muted-foreground">A newer snapshot replaces only the same source and date.</p>{preview.map((s,i)=><p className="my-1 text-xs" key={i}>{s.source} · {s.date}</p>)}<Button size="sm" disabled={pending} onClick={save}>{pending?'Saving…':'Save snapshots'}</Button></div>}
 {message&&<p role="status" className="mt-2 text-xs">{message}</p>}
 </SectionCard>;
}
