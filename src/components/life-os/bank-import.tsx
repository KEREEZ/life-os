"use client";
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SectionCard } from './layout';
import { parseBankCsv } from '@/lib/imports';

type Row=ReturnType<typeof parseBankCsv>[number];
export function BankImport(){
 const qc=useQueryClient();const [csv,setCsv]=useState('');const [rows,setRows]=useState<Row[]>([]);const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
 const [ready,setReady]=useState(false);
 async function request(contents:string,apply:boolean){setBusy(true);setMessage('');try{const res=await fetch('/api/finance/import',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({csv:contents,apply})});const result=await res.json();if(!res.ok)throw new Error(result.error||'Import failed.');if(apply){setRows([]);setReady(false);setCsv('');setMessage(`${result.imported} imported; ${result.duplicates} previously imported rows skipped.`);for(const key of ['items','stats','calendar','insights'])qc.invalidateQueries({queryKey:[key]});}else{setRows(result.rows);setReady(true);setMessage(`${result.rows.length} new rows; ${result.duplicates} previously imported rows skipped.`);}}catch(e){setMessage(e instanceof Error?e.message:'Import failed.');setReady(false);}finally{setBusy(false);}}
 return <SectionCard title="Bank statement import" icon="Receipt"><p className="text-xs text-muted-foreground">MAD only. CSV columns: date (YYYY-MM-DD), description, amount (negative for expenses, positive for income), optional category. Review before saving.</p>
 <Input className="mt-3" type="file" accept=".csv,text/csv" disabled={busy} aria-label="Bank statement CSV" onChange={async e=>{const file=e.target.files?.[0];setReady(false);setRows([]);if(!file)return;if(file.size>1000000){setMessage('Choose a CSV under 1 MB.');return;}const text=await file.text();setCsv(text);try{parseBankCsv(text);await request(text,false);}catch(err){setMessage(err instanceof Error?err.message:'Invalid CSV.');}}}/>
 {message&&<p role="status" className="mt-2 text-sm">{message}</p>}
 {ready&&rows.length>0&&<><div className="mt-3 max-h-48 overflow-y-auto text-xs">{rows.map(r=><div key={r.metadata.importKey} className="flex justify-between gap-2 border-b py-2"><span>{r.dueDate.slice(0,10)} · {r.title}</span><strong>{r.metadata.kind==='expense'?'−':'+'}{r.metadata.amount.toFixed(2)} MAD</strong></div>)}</div><Button className="mt-3" size="sm" disabled={busy} onClick={()=>request(csv,true)}>Import {rows.length} transactions</Button></>}
 </SectionCard>;
}
