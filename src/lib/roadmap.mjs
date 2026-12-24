// Date-only arithmetic avoids DST and client timezone drift.
const format=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'});
export function dateKey(value){
  if(!value)return null;
  if(typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)){
    const parsed=new Date(value+'T00:00:00Z');
    return Number.isFinite(+parsed)&&parsed.toISOString().slice(0,10)===value?value:null;
  }
  const parsed=new Date(value);if(!Number.isFinite(+parsed))return null;
  const parts=Object.fromEntries(format.formatToParts(parsed).map(p=>[p.type,p.value]));
  return parts.year+'-'+parts.month+'-'+parts.day;
}
const iso=d=>d.toISOString().slice(0,10);
export function shiftDay(key,delta){const d=new Date(key+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+delta);return iso(d);}
export function roadmapWindow(anchor,mode){
  const d=new Date(anchor+'T00:00:00Z');
  if(mode==='week'){const offset=(d.getUTCDay()+6)%7;return Array.from({length:7},(_,i)=>shiftDay(anchor,i-offset));}
  const first=anchor.slice(0,7)+'-01';
  const n=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();
  return Array.from({length:n},(_,i)=>shiftDay(first,i));
}
export function roadmapSpan(item,days){
  const start=dateKey(item.startDate)||dateKey(item.scheduledAt),end=dateKey(item.dueDate);
  const a=start||end,b=end||start;
  if(!a||!b||a>b||b<days[0]||a>days.at(-1))return null;
  return {first:a<=days[0]?0:days.indexOf(a),last:b>=days.at(-1)?days.length-1:days.indexOf(b)};
}
export function boardGroup(status){return ['inbox','active','snoozed','done'].includes(status)?status:null;}
