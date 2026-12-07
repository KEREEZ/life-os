import { financeSummary, amountOf, dateOf } from './finance.ts';

type Entry = { id: string; title: string; type: string; status: string; dueDate?: string | null; scheduledAt?: string | null; startDate?: string | null; createdAt: string; priority?: number; metadata?: Record<string, any> };
const date = (i: Entry) => (i.dueDate || i.scheduledAt || i.startDate || '').slice(0,10);
export function addDays(day: string, n: number) {
  const d = new Date(`${day}T12:00:00Z`); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10);
}
export function buildBriefing(items: Entry[], today: string) {
  const active = items.filter(i=>i.status==='active');
  const tasks = active.filter(i=>i.type==='task' && !i.metadata?.studyPlan && date(i));
  return { overdue: tasks.filter(i=>date(i)<today), study: active.filter(i=>i.metadata?.studyPlan && date(i) && date(i)<=today), events: active.filter(i=>i.type==='event' && !i.metadata?.studyPlan && date(i)===today), today: tasks.filter(i=>date(i)===today) };
}
export function studySchedule(items: Entry[], today: string, dailyCapacity = 5) {
  const sessions = items.filter(i=>i.status==='active' && i.metadata?.studyPlan && (i.type==='task'||i.type==='event') && date(i));
  const counts = new Map<string,number>();
  for(const i of sessions.filter(i=>date(i)>=today)) counts.set(date(i),(counts.get(date(i))||0)+1);
  const overdue = sessions.filter(i=>date(i)<today).sort((a,b)=>(b.priority||0)-(a.priority||0)||date(a).localeCompare(date(b)));
  let day=today;
  const capacity = Math.max(1,Math.floor(dailyCapacity)||1);
  return overdue.map(i=>{while((counts.get(day)||0)>=capacity) day=addDays(day,1); counts.set(day,(counts.get(day)||0)+1); return {id:i.id,date:day};});
}
export function forecastBalance(items: Entry[], today: string, until: string) {
  const summary=financeSummary(items.filter(i=>i.type==='finance'),today.slice(0,7),today);
  const scheduled=[...summary.bills,...summary.recurringIncome].filter(i=>i.dueDate && dateOf(i)<=until);
  let income=0,expenses=0;
  for(const i of scheduled) {
    const amount=amountOf(i);
    if(i.metadata?.kind==='income') income+=amount; else expenses+=amount;
  }
  return {balance:summary.balance,income,expenses,projected:summary.balance+income-expenses};
}
export function parseCapture(raw: string, today: string) {
  const text=raw.trim();
  const match=text.match(/^(spent|received)\s+(\d+(?:[.,]\d{1,2})?)\s*(?:MAD|DH)\s+(?:on|for|from)\s+(.+)$/i);
  if(match) {const amount=Number(match[2].replace(',','.')); if(amount>0 && Number.isFinite(amount)) return {title:match[3].trim(),type:'finance',status:'done',dueDate:`${today}T12:00:00.000Z`,metadata:{kind:match[1].toLowerCase()==='spent'?'expense':'income',amount,currency:'MAD'}}; }
  return null;
}
