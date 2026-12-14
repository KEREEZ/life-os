import {createHash} from 'node:crypto';
const norm=s=>String(s||'').normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export const localDay=(now=Date.now())=>new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(now));
export function nextReview(previous,correct,now=Date.now()){
 const interval=correct?Math.min(30,Math.max(2,(previous?.interval||1)*2)):1;
 const due=new Date(localDay(now)+'T12:00:00Z');due.setUTCDate(due.getUTCDate()+interval);
 return {interval,due:due.toISOString().slice(0,10),correct,attempts:(previous?.attempts||0)+1,updatedAt:new Date(now).toISOString()};
}
export function grade(expected,selected){
 if(!Array.isArray(selected)||!selected.every(Number.isInteger))return false;
 const a=[...new Set(expected)].sort(),b=[...new Set(selected)].sort();
 return a.length>0&&a.length===b.length&&a.every((v,i)=>v===b[i]);
}
export function bank(papers,materials,sources){
 const list=[];
 for(const p of papers)for(const q of p.questions||[])list.push({...q,topic:q.topic||'Non classé',paper:p.title,year:p.year,origin:'annale'});
 for(const m of materials){const src=sources.find(s=>s.id===m.sourceId&&s.hash===m.hash);if(!src||m.mode!=='quiz'||!Array.isArray(m.content))continue;
 for(const q of m.content)list.push({...q,topic:src.module,sourceId:src.id,sourceHash:src.hash,origin:'généré'});}
 return list.filter(q=>typeof q.question==='string'&&Array.isArray(q.options)&&q.options.length>=2&&q.options.every(x=>typeof x==='string')&&Array.isArray(q.correct)&&q.correct.length&&q.correct.every(x=>Number.isInteger(x)&&x>=0&&x<q.options.length)).map(q=>({...q,id:createHash('sha256').update(JSON.stringify([q.origin,norm(q.question),q.options,q.correct,q.sourceId||null])).digest('hex')}));
}
export function rankings(papers){
 const map=new Map();for(const p of papers){const seen=new Set();for(const q of p.questions||[]){const t=String(q.topic||'Non classé').trim()||'Non classé',k=norm(t);const x=map.get(k)||{topic:t,count:0,years:new Set(),papers:0};x.count++;x.years.add(p.year);if(!seen.has(k)){x.papers++;seen.add(k);}map.set(k,x);}}
 return [...map.values()].map(x=>({...x,years:[...x.years].sort(),share:papers.length?Math.round(100*x.papers/papers.length):0})).sort((a,b)=>b.papers-a.papers||b.count-a.count);
}
export function queue(questions,records,topics,courseIds,rank,now=Date.now()){
 const seen=new Set(),today=localDay(now);
 return questions.filter(q=>{if(seen.has(q.id))return false;seen.add(q.id);return (q.origin==='annale'?topics.includes(norm(q.topic)):courseIds.includes(q.sourceId))&&(!records[q.id]||records[q.id].due<=today);}).sort((a,b)=>{
 const priority=q=>records[q.id]?(records[q.id].correct?2:3):1;
 return priority(b)-priority(a)||(rank.find(x=>norm(x.topic)===norm(b.topic))?.papers||0)-(rank.find(x=>norm(x.topic)===norm(a.topic))?.papers||0);
 });
}
export const topicKey=norm;
