import { db } from '@/lib/db';
import { getUserFromRequest } from '@/lib/auth';
import { ok, bad, parseBody } from '@/lib/api';
import { parseBankCsv, remainingBankRows } from '@/lib/imports';

export const dynamic='force-dynamic';

export async function POST(req:Request){
 const session=await getUserFromRequest(req);
 if(!session?.twoFactorVerified)return bad('Sign in to import transactions.',401);
 const body=await parseBody(req);
 if(typeof body.csv!=='string'||body.csv.length>1000000)return bad('Provide a CSV under 1 MB.');
 try {
  const rows=parseBankCsv(body.csv);
  const result=await db.$transaction(async tx=>{
   const existing=await tx.item.findMany({where:{type:'finance'},select:{metadata:true}});
   const previous=existing.map(i=>{try{return {metadata:JSON.parse(i.metadata||'{}')};}catch{return {};}});
   const remaining=remainingBankRows(rows,previous);
   if(body.apply!==true)return {rows:remaining,duplicates:rows.length-remaining.length,imported:0};
   const domain=await tx.domain.findUnique({where:{key:'wealth'},select:{id:true}});
   const data=remaining.map(r=>({...r,domainId:domain?.id||null,metadata:JSON.stringify(r.metadata)}));
   if(data.length)await tx.item.createMany({data});
   return {rows:[],duplicates:rows.length-remaining.length,imported:data.length};
  },{isolationLevel:'Serializable'});
  return ok(result);
 }catch(e){return bad(e instanceof Error?e.message:'Could not import CSV.');}
}
