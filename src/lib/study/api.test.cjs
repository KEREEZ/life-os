const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const ts=require('typescript');
test('study API authorization, source isolation, import dedupe, AI caching, token scope and revocation',async()=>{
 const {normalizeSource}=await import('./engine.mjs');
 const map=new Map();let calls=0;
 const setting={
 findUnique:async({where})=>map.has(where.id)?{id:where.id,value:map.get(where.id)}:null,
 findMany:async({where})=>[...map].filter(([id])=>id.startsWith(where.id.startsWith)).map(([id,value])=>({id,value})),
 create:async({data})=>{map.set(data.id,data.value);return data},
 upsert:async({where,create,update})=>{map.set(where.id,map.has(where.id)?update.value:create.value);return {id:where.id,value:map.get(where.id)}},
 deleteMany:async({where})=>{for(const id of where.id.in)map.delete(id)}
 };
 const db={setting,$transaction:async list=>Promise.all(list)};
 const auth={getUserFromRequest:async req=>{let id=req.headers.get('x-test-user');return id?{userId:id}:null},ok:data=>Response.json(data),bad:(error,status=400)=>Response.json({error},{status})};
 const ai={getAIPrefs:async()=>({aiEnabled:true}),aiChatCompletion:async()=>{calls++;return 'A summary [p. 1]'}};
 const code=ts.transpileModule(fs.readFileSync(__dirname+'/../../app/api/study/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const context={exports:{},require:n=>n==='@/lib/db'?{db}:n==='@/lib/auth-utils'?auth:n==='@/lib/ai-provider'?ai:n==='@/lib/study/engine.mjs'?{normalizeSource}:require(n),URL,Request,Response};
 vm.runInNewContext(code,context);
 const {GET,POST}=context.exports;
 function req(body,user,token){return new Request('https://example.test/api/study',{method:body?'POST':'GET',headers:{...(user?{'x-test-user':user}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})})}
 const imp={action:'import',source:{path:'Cardio/ECG.pdf',pages:[{page:1,text:'cours'}]}};
 assert.equal((await GET(req())).status,401);
 assert.equal((await POST(req(imp))).status,401);
 const {token}=await (await POST(req({action:'rotateSync'},'a'))).json();
 assert.match(token,/^study_[a-f0-9]{64}$/);
 assert.equal((await GET(req(null,null,token))).status,401);
 assert.equal((await POST(req({action:'rotateSync'},null,token))).status,403);
 const imported=await (await POST(req(imp,null,token))).json();
 assert.equal((await (await POST(req(imp,null,token))).json()).unchanged,true);
 assert.equal((await (await GET(req(null,'b'))).json()).sources.length,0);
 const a=await (await GET(req(null,'a'))).json();assert.equal(a.sources.length,1);assert.equal(a.sources[0].pageCount,1);assert.equal(a.sources[0].pages,undefined);
 const gen={action:'generate',sourceId:imported.id,mode:'summary'};
 assert.equal((await POST(req(gen,null,token))).status,403);
 assert.equal((await POST(req(gen,'b'))).status,404);
 assert.equal((await POST(req(gen,'a'))).status,200);assert.equal((await POST(req(gen,'a'))).status,200);assert.equal(calls,1);
 await POST(req({action:'revokeSync'},'a'));
 assert.equal((await POST(req(imp,null,token))).status,401);
});
