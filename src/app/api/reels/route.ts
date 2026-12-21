import { db } from "@/lib/db";
import { getUserFromRequest, ok, bad } from "@/lib/auth-utils";
import { createHash, randomBytes } from "node:crypto";
export const dynamic="force-dynamic";
const hash=(s:string)=>createHash("sha256").update(s).digest("hex");
const prefix=(id:string)=>"reels-"+id+"-";
export async function GET(req:Request){
 const s=await getUserFromRequest(req);if(!s)return bad("Unauthorized",401);
 const p=prefix(s.userId);
 const rows=await db.setting.findMany({where:{id:{startsWith:p+"item-"}},take:500});
 return ok({connected:!!await db.setting.findUnique({where:{id:p+"owner"}}),items:rows.map(r=>JSON.parse(r.value)).sort((a,b)=>b.importedAt.localeCompare(a.importedAt))});
}
export async function POST(req:Request){
 const s=await getUserFromRequest(req);
 const bearer=req.headers.get("authorization")?.match(/^Bearer (reels_[a-f0-9]{64})$/)?.[1];
 const token=!s&&bearer?await db.setting.findUnique({where:{id:"reels-token-"+hash(bearer)}}):null;
 const owner=s?.userId||token?.value;
 if(!owner)return bad("Unauthorized",401);
 const p=prefix(owner);
 try{
 const raw=await req.text();if(raw.length>350000)return bad("Request too large",413);
 const b=JSON.parse(raw);
 if(!s&&b.action!=="import")return bad("Import-only key",403);
 if(b.action==="rotate"||b.action==="revoke"){
 const old=await db.setting.findUnique({where:{id:p+"owner"}});
 const key="reels_"+randomBytes(32).toString("hex"),digest=hash(key);
 await db.$transaction(async tx=>{
 if(old)await tx.setting.deleteMany({where:{id:{in:[p+"owner","reels-token-"+old.value]}}});
 if(b.action==="rotate"){await tx.setting.create({data:{id:p+"owner",value:digest}});await tx.setting.create({data:{id:"reels-token-"+digest,value:owner}});}
 });
 return ok(b.action==="rotate"?{token:key}:{revoked:true});
 }
 if(b.action==="import"){
 if(!Array.isArray(b.items)||b.items.length===0||b.items.length>10)return bad("Import 1–10 reels");
 const items=b.items.map((r:any)=>{
 if(typeof r.code!=="string"||!/^[A-Za-z0-9_-]{5,30}$/.test(r.code))throw Error("Invalid reel code");
 if(typeof r.caption!=="string"||typeof r.transcript!=="string"||r.caption.length>10000||r.transcript.length>20000)throw Error("Invalid content");
 if(!["local_whisper_base","no_audio"].includes(r.transcriptionStatus))throw Error("Invalid transcription status");
 return {code:r.code,url:"https://www.instagram.com/reel/"+r.code+"/",caption:r.caption,transcript:r.transcript,transcriptionStatus:r.transcriptionStatus,status:"pending",importedAt:new Date().toISOString()};
 });
 if(new Set(items.map((r:any)=>r.code)).size!==items.length)return bad("Duplicate reel");
 let added=0;
 for(const item of items){const id=p+"item-"+item.code;const result=await db.setting.createMany({data:[{id,value:JSON.stringify(item)}],skipDuplicates:true});added+=result.count;}
 return ok({added,duplicates:items.length-added});
 }
 if(b.action==="review"){
 if(typeof b.code!=="string"||!/^[A-Za-z0-9_-]{5,30}$/.test(b.code)||!["pending","approved","rejected"].includes(b.status)||typeof b.notes!=="string"||b.notes.length>12000)return bad("Invalid review");
 const id=p+"item-"+b.code;const row=await db.setting.findUnique({where:{id}});if(!row)return bad("Not found",404);
 const item=JSON.parse(row.value);await db.setting.update({where:{id},data:{value:JSON.stringify({...item,status:b.status,notes:b.notes})}});return ok({saved:true});
 }
 return bad("Unknown action");
 }catch{return bad("Invalid reel request",422);}
}
