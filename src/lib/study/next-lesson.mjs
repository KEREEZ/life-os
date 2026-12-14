const clean = value => String(value ?? '').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
const planned = row => ['active','in_progress'].includes(row.status);
export function studyMetadata(row) {
  try {
    const value=typeof row?.metadata==="string"?JSON.parse(row.metadata):row?.metadata;
    return value && typeof value==="object" && !Array.isArray(value)?value:{};
  } catch {return {};}
}
function moduleKey(value) {
  const name=clean(value);
  if (/cardio|cardiaque/.test(name))return 'cardio';
  if (/digest/.test(name))return 'digestif';
  if (/communicat/.test(name))return 'communication';
  if (/endocrin|diabet|metaboli/.test(name))return 'endocrino';
  if (/respir|pneumo/.test(name))return 'respiratoire';
  if (/dermat/.test(name))return 'dermato';
  return name.replace(/^(revision|examen)\s*[—-]?\s*/,'').trim();
}
function dayFor(date, timezone) {
  try {const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:timezone,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date).map(x=>[x.type,x.value])); return [p.year,p.month,p.day].join('-');}
  catch {return date.toISOString().slice(0,10);}
}
function lessonToday(now, meta, ts, zone) {
  // The planner supplies an explicit local start. Respect its offset if present,
  // even on clients whose timezone database disagrees with this plan.
  if (/^\d{4}-\d{2}-\d{2}$/.test(meta.studyDate??'') && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(meta.localStart??'')){
    const offset=Date.parse(meta.studyDate+'T'+meta.localStart+':00Z')-ts;
    if(Number.isFinite(offset)&&Math.abs(offset)<=14*60*60*1000)return new Date(now+offset).toISOString().slice(0,10);
  }
  return dayFor(new Date(now),zone);
}
export function pickStudyProject(projects) {
  return (projects??[]).find(p=>p.status==='active' && /\brevisions?\b|\bexamens?\b|\bstudy\b/.test(clean(p.name)) && /\bs\s*\d+\b/.test(clean(p.name)));
}
export function selectNextStudy(rows, now=Date.now()) {
  const all=rows??[], exams=new Map();
  for(const row of all) {
    const meta=studyMetadata(row), ts=Date.parse(row.scheduledAt??row.startDate??'');
    if(row.type!=='event'||!meta.exam||!planned(row)||!Number.isFinite(ts))continue;
    const key=moduleKey(meta.module??row.title);
    const old=exams.get(key);
    if(!old||(ts>=now&&(old.ts<now||ts<old.ts))||(ts<now&&old.ts<now&&ts>old.ts))exams.set(key,{row,ts});
  }
  const candidates=[];
  for(const row of all){
    const meta=studyMetadata(row), ts=Date.parse(row.scheduledAt??'');
    if(row.type!=='task'||!planned(row)||!meta.studyPlan||!Number.isFinite(ts))continue;
    const exam=exams.get(moduleKey(meta.module));
    if(exam&&(exam.ts<now||ts>=exam.ts))continue;
    const zone=typeof meta.timezone==='string'?meta.timezone:'UTC';
    const day=/^\d{4}-\d{2}-\d{2}$/.test(meta.studyDate??'')?meta.studyDate:dayFor(new Date(ts),zone);
    candidates.push({row,meta,ts,day,today:lessonToday(now,meta,ts,zone),exam});
  }
  if(!candidates.length)return null;
  const fresh=candidates.filter(x=>x.day>=x.today);
  const pool=fresh.length?fresh:candidates;
  const regular=pool.filter(x=>x.meta.studyNeedsReview!==true);
  const list=regular.length?regular:pool;
  list.sort((a,b)=>(fresh.length?a.day.localeCompare(b.day):b.day.localeCompare(a.day))||
    (a.exam?.ts??Infinity)-(b.exam?.ts??Infinity)||a.ts-b.ts||a.row.id.localeCompare(b.row.id));
  const x=list[0];
  return {lesson:x.row,exam:x.exam?.row??null,metadata:x.meta,overdue:x.day<x.today,reviewCount:candidates.filter(a=>a.meta.studyNeedsReview===true).length};
}
export function relativeStudyPath(value) {
  if (typeof value!=='string'||value.length>1500)return null;
  let path=value.replaceAll('\\','/').trim();
  const root=path.match(/^[a-z]:\/.*?\/Revision S5\/(.+)$/i);
  if(root)path=root[1];
  if(!path||path.length>500||path.startsWith('/')||path.includes(':')||path.split('/').some(p=>!p||p==='.'||p==='..'))return null;
  return path;
}
export function studySupport(lesson, source) {
  const meta=studyMetadata(lesson);
  const path=relativeStudyPath(meta.sourcePath);
  if(source?.id&&source.pageCount>0)return {status:'ready',path,source};
  if(meta.studySupportStatus==='ocr')return {status:'ocr',path,source:null};
  if(path&&!/\.(pdf|pptx|docx|txt|md)$/i.test(path))return {status:'unsupported',path,source:null};
  return {status:path?'not-imported':'unlinked',path,source:null};
}
export function reviewStudyPatch(lesson, action) {
  if (action==='done')return {id:lesson.id,status:'done'};
  if (action!=='review')throw Error('Unknown outcome');
  return {id:lesson.id,metadata:{...studyMetadata(lesson),studyNeedsReview:true}};
}
