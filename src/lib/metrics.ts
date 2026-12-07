export type Category='study'|'gaming'|'social'|'other';
export type Metrics =
 | {source:'anki';date:string;decks:{name:string;new:number;learning:number;review:number;total:number}[];reviewedToday?:number}
 | {source:'health';date:string;steps?:number;sleepMinutes?:number;weightKg?:number}
 | {source:'screen';date:string;apps:{name:string;category:Category;seconds:number}[]};

const count=(v:unknown,max=100000000)=>{if(typeof v!=='number'||!Number.isSafeInteger(v)||v<0||v>max)throw new Error('Invalid metric count.');return v;};
const name=(v:unknown)=>{if(typeof v!=='string'||!v.trim()||v.length>250)throw new Error('Invalid name.');return v.trim();};
export function parseMetrics(value:unknown):Metrics {
 if(!value||typeof value!=='object'||Array.isArray(value))throw new Error('Expected a metrics object.');
 const v=value as Record<string,any>,date=v.date;
 if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date))throw new Error('Invalid date.');
 const d=new Date(`${date}T12:00:00Z`);if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==date)throw new Error('Invalid date.');
 if(v.source==='anki'){
  if(!Array.isArray(v.decks)||v.decks.length>2000)throw new Error('Expected deck statistics.');
  const decks=v.decks.map((x:any)=>({name:name(x?.name),new:count(x?.new),learning:count(x?.learning),review:count(x?.review),total:count(x?.total)}));
  return {source:'anki',date,decks,...(v.reviewedToday===undefined?{}:{reviewedToday:count(v.reviewedToday)})};
 }
 if(v.source==='health'){
  const result:Extract<Metrics,{source:'health'}>={source:'health',date};
  if(v.steps!==undefined)result.steps=count(v.steps,1000000);
  if(v.sleepMinutes!==undefined)result.sleepMinutes=count(v.sleepMinutes,1440);
  if(v.weightKg!==undefined){if(typeof v.weightKg!=='number'||!Number.isFinite(v.weightKg)||v.weightKg<=0||v.weightKg>1000)throw new Error('Invalid weight.');result.weightKg=v.weightKg;}
  if(Object.keys(result).length===2)throw new Error('No health readings provided.');return result;
 }
 if(v.source==='screen'){
  if(!Array.isArray(v.apps)||v.apps.length>2000)throw new Error('Expected app usage data.');
  const apps=v.apps.map((x:any)=>{if(!['study','gaming','social','other'].includes(x?.category))throw new Error('Invalid app category.');return {name:name(x.name),category:x.category as Category,seconds:count(x.seconds,86400)};});
  return {source:'screen',date,apps};
 }
 throw new Error('Unsupported source.');
}

export function summarizeMetrics(v:Metrics){
 if(v.source==='anki')return {due:v.decks.reduce((n,d)=>n+d.new+d.learning+d.review,0),total:v.decks.reduce((n,d)=>n+d.total,0),...(v.reviewedToday===undefined?{}:{reviewedToday:v.reviewedToday})};
 if(v.source==='health'){const {source,date,...readings}=v;return readings;}
 const seconds={study:0,gaming:0,social:0,other:0};for(const a of v.apps)seconds[a.category]+=a.seconds;
 return {totalMinutes:Math.round(Object.values(seconds).reduce((a,b)=>a+b,0)/60),studyMinutes:Math.round(seconds.study/60),gamingMinutes:Math.round(seconds.gaming/60),socialMinutes:Math.round(seconds.social/60),otherMinutes:Math.round(seconds.other/60)};
}
