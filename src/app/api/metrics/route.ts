import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';
import { ok,bad,parseBody } from '@/lib/api';
import { parseMetrics } from '@/lib/metrics';

export const dynamic='force-dynamic';
export async function GET(req:Request){
 const session=await getUserFromRequest(req);if(!session?.twoFactorVerified)return bad('Sign in first.',401);
 const prefix=`personal-metrics:${session.userId}:`;
 const rows=await db.setting.findMany({where:{id:{startsWith:prefix}},orderBy:{id:'desc'},take:300});
 const snapshots=rows.flatMap(r=>{try{return [parseMetrics(JSON.parse(r.value))];}catch{return [];}}).sort((a,b)=>b.date.localeCompare(a.date));
 return ok({snapshots});
}
export async function POST(req:Request){
 const session=await getUserFromRequest(req);if(!session?.twoFactorVerified)return bad('Sign in first.',401);
 const body=await parseBody(req);try{
  const raw=Array.isArray(body)?body:[body];if(raw.length<1||raw.length>100)throw new Error('Provide 1–100 daily snapshots.');
  const snapshots=raw.map(parseMetrics);const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Casablanca',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
  if(snapshots.some(s=>s.date>today))throw new Error('Future snapshots cannot be imported.');
  await db.$transaction(snapshots.map(s=>{const id=`personal-metrics:${session.userId}:${s.date}:${s.source}`;const value=JSON.stringify(s);return db.setting.upsert({where:{id},create:{id,value},update:{value}});}));
  return ok({saved:snapshots.length});
 }catch(e){return bad(e instanceof Error?e.message:'Import failed.');}
}
