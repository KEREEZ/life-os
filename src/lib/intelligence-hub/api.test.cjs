const {test}=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),vm=require("node:vm");
const ts=require("typescript");
test("Intelligence routes require session, preserve user isolation, return sourced hits and never auto-write tasks",async()=>{
 const engine=await import("./engine.mjs"),policy=await import("../agent-policy.mjs");
 const records=new Map([
 ["study-a-source-test",JSON.stringify({kind:"source",path:"Cardio/ecg.pdf",module:"Cardio",hash:"h",pages:[{page:2,text:"ECG cardiaque sémiologie"}]})],
 ["study-b-source-test",JSON.stringify({kind:"source",path:"Secret",module:"Other",hash:"h",pages:[{page:1,text:"cardiaque secret"}]})]
 ]);
 const setting={findMany:async({where})=>[...records].filter(([id])=>id.startsWith(where.id.startsWith)).map(([id,value])=>({id,value})),findUnique:async({where})=>records.has(where.id)?{id:where.id,value:records.get(where.id)}:null,upsert:async({where,create,update})=>{records.set(where.id,records.has(where.id)?update.value:create.value);return {id:where.id}}};
 let writes=0;
 const db={setting,item:{findMany:async()=>[],update:async()=>{writes++}}};
 const auth={getUserFromRequest:async req=>req.headers.has("x-test-user")?{userId:req.headers.get("x-test-user")}:null,ok:d=>Response.json(d),bad:(error,status=400)=>Response.json({error},{status})};
 const ai={getAIPrefs:async()=>({aiEnabled:true}),aiChatCompletion:async()=> "Réponse [1]"};
 const source=fs.readFileSync(__dirname+"/../../app/api/intelligence/route.ts","utf8"),code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const ctx={exports:{},process:{env:{}},URL,Request,Response,require:n=>n==="@/lib/db"?{db}:n==="@/lib/auth-utils"?auth:n==="@/lib/ai-provider"?ai:n==="@/lib/intelligence-hub/engine.mjs"?engine:n==="@/lib/agent-policy.mjs"?policy:require(n)};
 vm.runInNewContext(code,ctx);const {GET,POST}=ctx.exports;
 function req(body,user){return new Request("https://local.test/api/intelligence",{method:body?"POST":"GET",headers:user?{"x-test-user":user}:{},...(body?{body:JSON.stringify(body)}:{})})}
 assert.equal((await GET(req())).status,401);assert.equal((await POST(req({action:"search",query:"cardiaque"}))).status,401);
 const found=await(await POST(req({action:"search",query:"cardiaque"},"a"))).json();assert.equal(found.matches.length,1);assert.equal(found.matches[0].page,2);assert.equal(found.matches[0].title,"Cardio/ecg.pdf");
 const answer=await(await POST(req({action:"chief",query:"cardiaque"},"a"))).json();assert.equal(answer.answer,"Réponse [1]");assert.equal(writes,0);
 const imp=await POST(req({action:"importPast",title:"Cardio",year:2024,questions:[{question:"ECG?",topic:"Cardio"}]},"a"));assert.equal(imp.status,200);
 assert.equal((await(await GET(req(null,"a"))).json()).past.total,1);assert.equal((await(await GET(req(null,"b"))).json()).past.total,0);
 const plan=await(await POST(req({action:"plan",day:"2026-12-15"},"a"))).json();assert.equal(plan.proposals.length,0);assert.equal(writes,0);
 assert.equal((await POST(req({action:"apply",id:plan.id},"b"))).status,404);
 const change=await POST(req({action:"agentPolicy",policy:{knowledge:false,annales:false,planner:false}},"a"));assert.equal(change.status,200);
 assert.equal((await POST(req({action:"search",query:"cardiaque"},"a"))).status,403);
 assert.equal((await POST(req({action:"plan",day:"2026-12-15"},"a"))).status,403);
 assert.equal((await POST(req({action:"apply",id:plan.id},"a"))).status,403);
 assert.equal((await POST(req({action:"importPast",title:"Another",year:2024,questions:[{question:"ECG?"}]},"a"))).status,403);
 assert.equal((await POST(req({action:"undo",id:plan.id},"a"))).status,409);
 assert.equal((await(await GET(req(null,"a"))).json()).agentPolicy.planner,false);
 assert.equal((await(await GET(req(null,"b"))).json()).agentPolicy.planner,true);
 assert.equal((await POST(req({action:"agentPolicy",policy:{knowledge:"false",annales:false,planner:false}},"a"))).status,400);
 assert.equal((await POST(req({action:"search",query:"cardiaque"},"b"))).status,200);
});
