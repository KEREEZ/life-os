const {test}=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const ts=require('typescript');
test('study API authorization, source isolation, import dedupe, AI caching, token scope and revocation',async()=>{
 const {normalizeSource}=await import('./engine.mjs');
 const plus=await import('./plus-transfer.mjs');
 const next=await import('./next-lesson.mjs');
 const map=new Map();let calls=0;let aiOutput='A summary [p. 1]';
 const setting={
 findUnique:async({where})=>map.has(where.id)?{id:where.id,value:map.get(where.id)}:null,
 findMany:async({where})=>[...map].filter(([id])=>id.startsWith(where.id.startsWith)).map(([id,value])=>({id,value})),
 create:async({data})=>{map.set(data.id,data.value);return data},
 upsert:async({where,create,update})=>{map.set(where.id,map.has(where.id)?update.value:create.value);return {id:where.id,value:map.get(where.id)}},
 deleteMany:async({where})=>{for(const id of where.id.in)map.delete(id)}
 };
 const db={setting,$transaction:async list=>Promise.all(list)};
 const auth={getUserFromRequest:async req=>{let id=req.headers.get('x-test-user');return id?{userId:id}:null},ok:data=>Response.json(data),bad:(error,status=400)=>Response.json({error},{status})};
 const ai={getAIPrefs:async()=>({aiEnabled:true}),aiChatCompletion:async()=>{calls++;return aiOutput}};
 const code=ts.transpileModule(fs.readFileSync(__dirname+'/../../app/api/study/route.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 const context={exports:{},require:n=>n==='@/lib/db'?{db}:n==='@/lib/auth-utils'?auth:n==='@/lib/ai-provider'?ai:n==='@/lib/study/engine.mjs'?{normalizeSource}:n==='@/lib/study/plus-transfer.mjs'?plus:n==='@/lib/study/next-lesson.mjs'?next:require(n),URL,Request,Response};
 vm.runInNewContext(code,context);
 const {GET,POST}=context.exports;
 function req(body,user,token,query=''){return new Request('https://example.test/api/study'+query,{method:body?'POST':'GET',headers:{...(user?{'x-test-user':user}:{}),...(token?{authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})})}
 const imp={action:'import',source:{path:'Cardio/ECG.pdf',pages:[{page:1,text:'Note fictive de test. Le catalogue contient trois fiches.'}]}};
 assert.equal((await GET(req())).status,401);
 assert.equal((await POST(req(imp))).status,401);
 const {token}=await (await POST(req({action:'rotateSync'},'a'))).json();
 assert.match(token,/^study_[a-f0-9]{64}$/);
 assert.equal((await GET(req(null,null,token))).status,401);
 assert.equal((await POST(req({action:'rotateSync'},null,token))).status,403);
 const imported=await (await POST(req(imp,null,token))).json();
 assert.equal((await (await POST(req(imp,null,token))).json()).unchanged,true);
 const lookup='?lookup='+encodeURIComponent(imp.source.path);
 const direct='?viewSource='+imported.id;
 assert.equal((await GET(req(null,null,token,lookup))).status,401);
 const found=await (await GET(req(null,'a',null,lookup))).json();
 assert.deepEqual(found.source,{id:imported.id,path:imp.source.path,pageCount:1});
 assert.equal((await (await GET(req(null,'b',null,lookup))).json()).source,null);
 assert.equal((await GET(req(null,'b',null,direct))).status,404);
 assert.deepEqual((await (await GET(req(null,'a',null,direct))).json()).pages,imp.source.pages);

 assert.equal((await (await GET(req(null,'b'))).json()).sources.length,0);
 const a=await (await GET(req(null,'a'))).json();assert.equal(a.sources.length,1);assert.equal(a.sources[0].pageCount,1);assert.equal(a.sources[0].pages,undefined);
 const gen={action:'generate',sourceId:imported.id,mode:'summary'};
 assert.equal((await POST(req(gen,null,token))).status,403);
 assert.equal((await POST(req(gen,'b'))).status,404);
 assert.equal((await POST(req(gen,'a'))).status,200);assert.equal((await POST(req(gen,'a'))).status,200);assert.equal(calls,1);
 const exportJob={action:'exportPlusStudy',sourceId:imported.id,mode:'summary'};
 assert.equal((await POST(req(exportJob,null,token))).status,403);
 assert.equal((await POST(req(exportJob,'b'))).status,404);
 const jobRes=await POST(req(exportJob,'a'));assert.equal(jobRes.status,200);
 const job=await jobRes.json();
 assert.equal(job.format,'lifeos-study-plus-job-v1');assert.deepEqual(job.pages,imp.source.pages);
 if(process.env.PLUS_FIXTURE_JOB)fs.writeFileSync(process.env.PLUS_FIXTURE_JOB,JSON.stringify(job));
 assert.match(job.sourceHash,/^[a-f0-9]{64}$/);assert.equal('token' in job,false);
 const result={format:'lifeos-study-plus-result-v1',sourceId:job.sourceId,sourceHash:job.sourceHash,mode:job.mode,content:'Résumé local [p. 1]'};
 if(process.env.PLUS_FIXTURE_RESULT){
   const real=JSON.parse(fs.readFileSync(process.env.PLUS_FIXTURE_RESULT,'utf8'));
   assert.equal(real.sourceId,job.sourceId);assert.equal(real.sourceHash,job.sourceHash);
   assert.match(real.content,/(trois|\b3\b)/i);
   const realImport=await POST(req({action:'importPlusStudy',result:real},'a'));
   assert.equal(realImport.status,200);assert.equal((await realImport.json()).content,real.content);
 }
 const localImport={action:'importPlusStudy',result};
 assert.equal((await POST(req(localImport,null,token))).status,403);
 assert.equal((await POST(req(localImport,'b'))).status,404);
 assert.equal((await POST(req({...localImport,result:{...result,content:'aucune citation'}},'a'))).status,422);
 assert.equal((await POST(req({...localImport,result:{...result,content:'fausse page [p. 9]'}},'a'))).status,422);
 const localRes=await POST(req(localImport,'a'));assert.equal(localRes.status,200);
 const local=await localRes.json();assert.equal(local.provider,'chatgpt-plus-local');assert.equal(local.content,result.content);
 const duplicate=await (await POST(req(localImport,'a'))).json();assert.equal(duplicate.id,local.id);
 const materials=(await (await GET(req(null,'a'))).json()).materials;
 assert.equal(materials.length,2);assert.equal(calls,1);
 const scene={title:'Repère fictif',caption:'Description de test',page:1,evidence:'Le catalogue contient   trois fiches.',visual:'flow'};
 const scenes=[scene,{...scene,title:'Deuxième repère'},{...scene,title:'Troisième repère'}];
 const movie={action:'generate',sourceId:imported.id,mode:'medatlas'};
 aiOutput=JSON.stringify(scenes.map(x=>({...x,page:9})));
 assert.equal((await POST(req(movie,'a'))).status,422);
 aiOutput=JSON.stringify(scenes.map(x=>({...x,evidence:'Une déclaration absente de la source.'})));
 assert.equal((await POST(req(movie,'a'))).status,422);
 aiOutput='```json\n'+JSON.stringify(scenes)+'\n```';
 const movieResponse=await POST(req(movie,'a'));
 assert.equal(movieResponse.status,200,await movieResponse.clone().text());
 assert.deepEqual((await movieResponse.json()).content,scenes);
 const callsAfterMovie=calls;
 assert.equal((await POST(req(movie,'a'))).status,200);
 assert.equal(calls,callsAfterMovie);
 const animationExport=await POST(req({...exportJob,mode:'medatlas'},'a'));
 assert.equal(animationExport.status,200);
 const animationJob=await animationExport.json();
 assert.deepEqual(animationJob.pages,imp.source.pages);
 const animation={...result,mode:'medatlas',content:JSON.stringify(scenes)};
 const localAnimation={action:'importPlusStudy',result:animation};
 assert.equal((await POST(req(localAnimation,null,token))).status,403);
 assert.equal((await POST(req(localAnimation,'b'))).status,404);
 const wrongScene={...animation,content:JSON.stringify(scenes.map(scene=>({...scene,page:99})))};
 assert.equal((await POST(req({...localAnimation,result:wrongScene},'a'))).status,422);
 const validAnimation=await POST(req(localAnimation,'a'));
 assert.equal(validAnimation.status,200,await validAnimation.clone().text());
 const storedAnimation=await validAnimation.json();
 assert.equal(storedAnimation.provider,'chatgpt-plus-local');
 assert.deepEqual(storedAnimation.content,scenes);
 assert.equal(calls,callsAfterMovie);

 await POST(req({...imp,source:{...imp.source,pages:[{page:1,text:'cours actualisé'}]}},'a'));
 assert.equal((await POST(req(localImport,'a'))).status,409);
 await POST(req({action:'revokeSync'},'a'));
 assert.equal((await POST(req(imp,null,token))).status,401);
});
