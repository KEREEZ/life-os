export const words=s=>String(s||"").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().match(/[a-z0-9]{3,}/g)||[];
const stop=new Set("les des une dans pour avec sur est sont que qui par aux pas the and from what how about".split(" "));
export function retrieve(query,docs,limit=8){
 const terms=[...new Set(words(query).filter(w=>!stop.has(w)))];
 if(!terms.length)return [];
 return docs.map(d=>{const title=words(d.title),text=words(d.text);
 const score=terms.reduce((n,w)=>n+(title.includes(w)?4:0)+(text.includes(w)?1+Math.log1p(text.filter(x=>x===w).length):0),0);
 return {...d,score};}).filter(d=>d.score>0).sort((a,b)=>b.score-a.score).slice(0,limit).map(d=>({...d,text:String(d.text).slice(0,1600)}));
}
export function pastStats(questions){
 const groups=new Map(),topics=new Map();
 for(const q of questions){const key=words(q.question).join(" ");if(!key)continue;const old=groups.get(key)||{question:q.question,years:[],count:0,topic:q.topic};old.count++;if(q.year&&!old.years.includes(q.year))old.years.push(q.year);groups.set(key,old);topics.set(q.topic,(topics.get(q.topic)||0)+1);}
 return {total:questions.length,topics:[...topics].map(([topic,count])=>({topic,count})).sort((a,b)=>b.count-a.count),repeated:[...groups.values()].filter(v=>v.years.length>1).sort((a,b)=>b.years.length-a.years.length)};
}
export function readiness(sources,materials,progress){
 return [...new Set(sources.map(s=>s.module))].map(module=>{
 const course=sources.filter(s=>s.module===module),ids=new Set(course.map(s=>s.id));
 const mats=materials.filter(m=>ids.has(m.sourceId)),attempts=progress.filter(p=>mats.some(m=>m.id===p.materialId&&m.mode==="quiz")&&Number.isFinite(p.data?.score));
 const tested=new Set(attempts.map(p=>mats.find(m=>m.id===p.materialId)?.sourceId));
 const average=attempts.length?Math.round(attempts.reduce((n,p)=>n+p.data.score,0)/attempts.length):null;
 const coverage=Math.round(100*tested.size/course.length);
 return {module,courses:course.length,tested:tested.size,coverage,average,attempts:attempts.length,untested:course.filter(c=>!tested.has(c.id)).map(c=>c.path),readiness:average===null?null:Math.round(coverage*0.4+average*0.6)};
 });
}
function casablancaMidnight(day){
 const base=Date.parse(day+"T00:00:00Z");if(!Number.isFinite(base))return NaN;
 const parts=new Intl.DateTimeFormat("en-GB",{timeZone:"Africa/Casablanca",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(base));
 const h=Number(parts.find(p=>p.type==="hour")?.value),m=Number(parts.find(p=>p.type==="minute")?.value);
 return base-(h*60+m)*60000;
}
export function cosine(a,b){if(!Array.isArray(a)||!Array.isArray(b)||a.length!==b.length||!a.length)return 0;let dot=0,x=0,y=0;for(let i=0;i<a.length;i++){dot+=a[i]*b[i];x+=a[i]*a[i];y+=b[i]*b[i]}return x&&y?dot/Math.sqrt(x*y):0}
export function planTasks(tasks,busy,day,capacity=4,now=Date.now()){
 const out=[];const intervals=busy.map(b=>({start:new Date(b.start).getTime(),end:new Date(b.end).getTime()})).filter(b=>Number.isFinite(b.start)&&Number.isFinite(b.end));
 const sorted=[...tasks].sort((a,b)=>(b.priority||0)-(a.priority||0)||String(a.dueDate||"9999").localeCompare(String(b.dueDate||"9999")));
 const base=casablancaMidnight(day); if(!Number.isFinite(base))return [];
 let used=0;
 for(const task of sorted){
 const duration=Math.max(15,Math.min(120,Number(task.minutes)||60));
 for(let offset=0;offset<7;offset++){
 const date=new Date(Date.parse(day+"T00:00:00Z")+offset*86400000).toISOString().slice(0,10);const startDay=casablancaMidnight(date);
 for(let hour=9;hour<18;hour++){
 if(hour===12||hour===13)continue;
 const start=startDay+hour*3600000,end=start+duration*60000;
 if(start<now||end>startDay+18*3600000||(hour<12&&end>startDay+12*3600000)||intervals.some(b=>start<b.end&&end>b.start)||out.filter(x=>x.at.slice(0,10)===new Date(start).toISOString().slice(0,10)).length>=capacity)continue;
 if(task.dueDate&&end>new Date(task.dueDate).getTime())continue;
 out.push({id:task.id,title:task.title,at:new Date(start).toISOString(),minutes:duration,previous:task.scheduledAt||null});intervals.push({start,end});used++;break;
 }
 if(out.some(x=>x.id===task.id))break;
 }
 }
 return out;
}
