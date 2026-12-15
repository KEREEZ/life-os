"use client";
import {useEffect,useMemo,useState,type ChangeEvent} from "react";
import {Activity,Heart,Brain,BookOpen,Play,Pause,RotateCcw,ChevronLeft,ChevronRight,Search,ZoomIn,ZoomOut,Layers,FlaskConical,MessageCircle} from "lucide-react";
import {atlasGroups,atlasPoints,atlasSearch} from "@/lib/study/medatlas-layout.mjs";
import {StudyCoursePages} from "../study-course-pages";
type Source={id:string;path:string;module:string;pageCount:number};
type Scene={title:string;caption:string;page:number;evidence:string;visual:"flow"|"block"|"pulse"|"person"};
type Material={id:string;sourceId:string;mode:string;content:Scene[]};
const atlasBridgeUrl="http://127.0.0.1:47643";
const atlasPairKey="lifeos-medatlas-pc-v1";
const pairFormat=/^[0-9a-f]{64}$/;
const colors=["#67d9ca","#a8a0f6","#f4bc81","#f28da9","#92c1f5","#aed78e","#e0c78e"];
const demo:Source[]=["ECG normal","Bradycardies","Tachycardies","Troubles de conduction","ECG pathologique","Rhumatisme articulaire aigu"].map((name,i)=>({id:"demo-"+i,path:"Cardiologie/"+name,module:"Cardiologie",pageCount:0}));
const title=(s:Source)=>s.path.split(/[\\/]/).pop()!.replace(/\.(pdf|docx|pptx|txt|md)$/i,"");
const short=(s:string,n:number)=>s.length>n?s.slice(0,n-1)+"…":s;
function labelLines(s:string){
 const words=s.split(/\s+/),lines=[""];
 for(const word of words){
   if(lines[0]&&lines.length===1&&lines[0].length+word.length>=19)lines.push("");
   const at=lines.length-1;
   lines[at]+=(lines[at]?" ":"")+word;
 }
 return lines.map(x=>short(x,21));
}
function Organ({module}:{module:string}){
 const m=atlasSearch(module);
 const props={size:44,strokeWidth:1.2};
 if(/card|coeur/.test(m))return <Heart {...props}/>;
 if(/pneum|respir/.test(m))return <svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
   <path d="M22 6v14m0-4-8 8m8-8 8 8M17 15c-2-5-6-1-8 3-3 5-5 12-5 16 0 3 3 4 7 3 4-1 7-3 7-7V17m9-2c2-5 6-1 8 3 3 5 5 12 5 16 0 3-3 4-7 3-4-1-7-3-7-7V17"/>
 </svg>;
 if(/digesti|gastro/.test(m))return <svg width="44" height="44" viewBox="0 0 44 44" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
   <path d="M19 5v9c0 7 5 10 10 8 4-2 6-7 4-11 5 1 8 6 7 12-1 7-7 11-14 11h-9c-4 0-6 2-6 5H6c0-6 4-10 10-10h4c3 0 4-2 3-4-6-3-9-7-9-13V5"/>
 </svg>;
 if(/derm/.test(m))return <Layers {...props}/>;
 if(/endo/.test(m))return <FlaskConical {...props}/>;
 if(/com[m]?unica/.test(m))return <MessageCircle {...props}/>;
 if(/neuro|psy/.test(m))return <Brain {...props}/>;
 if(/intern|urgenc/.test(m))return <Activity {...props}/>;
 return <BookOpen {...props}/>;
}
function Motion({scenes}:{scenes:Scene[]}){
 const [step,setStep]=useState(0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState(1);
 useEffect(()=>{if(!playing)return;const t=setTimeout(()=>{if(step===scenes.length-1)setPlaying(false);else setStep(step+1)},5000/speed);return()=>clearTimeout(t)},[playing,step,speed,scenes.length]);
 const s=scenes[step];if(!s)return null;
 return <div className="mt-5 rounded-2xl border border-white/10 bg-[#111a22] p-4"><div className="flex justify-between text-xs text-[#94a7b6]"><span>EXPLICATION VISUELLE</span><span>{step+1}/{scenes.length}</span></div><svg viewBox="0 0 320 160" className="mx-auto my-3 w-full max-w-sm" role="img" aria-label={s.title}>
 <g key={step} stroke="#a7eadf" strokeWidth="2" fill="none" strokeLinecap="round">
 {s.visual==="person"?<g><circle cx="160" cy="31" r="15"/><path d="M160 46v48m-36-26 36-15 36 15m-36 26-25 42m25-42 25 42"/><circle cx="172" cy="77" r="12" fill="#f28da9" fillOpacity=".25" stroke="#f28da9">{playing&&<animate attributeName="r" values="8;16;8" dur="1.5s" repeatCount="indefinite"/>}</circle></g>:s.visual==="pulse"?<g><path d="M25 80h65l12-10 19 20 22-55 18 85 20-40h114" stroke="#f28da9"/><circle cx="25" cy="80" r="4" fill="#a7eadf">{playing&&<animate attributeName="cx" values="25;295" dur="2.5s" repeatCount="indefinite"/>}</circle></g>:<g><rect x="24" y="54" width="272" height="52" rx="26"/>{s.visual==="block"&&<rect x="145" y="58" width="30" height="44" rx="10" fill="#f28da9" stroke="none"/>}{[0,1,2].map(i=><circle key={i} cx={45+i*30} cy="80" r="5" fill="#67d9ca" stroke="none">{playing&&<animate attributeName="cx" values={s.visual==="block"?"35;135;35":"35;285;35"} begin={i*.25+"s"} dur="2.5s" repeatCount="indefinite"/>}</circle>)}</g>}
 </g></svg><h3 className="font-semibold text-[#f0f7fa]">{s.title}</h3><p className="mt-2 text-sm leading-relaxed text-[#c4d1d9]">{s.caption}</p><details className="mt-2 text-xs text-[#94a7b6]"><summary>Source · page {s.page}</summary><p className="mt-2">{s.evidence}</p></details><div className="mt-4 flex flex-wrap items-center gap-2"><button aria-label="Précédent" onClick={()=>{setPlaying(false);setStep(Math.max(0,step-1))}} className="rounded-lg border p-2"><ChevronLeft size={16}/></button><button onClick={()=>{if(step===scenes.length-1&&!playing)setStep(0);setPlaying(!playing)}} className="flex items-center gap-2 rounded-lg bg-[#67d9ca] px-3 py-2 text-sm font-bold text-[#10201f]">{playing?<Pause size={16}/>:<Play size={16}/>} {playing?"Pause":"Lire"}</button><button aria-label="Suivant" onClick={()=>{setPlaying(false);setStep(Math.min(scenes.length-1,step+1))}} className="rounded-lg border p-2"><ChevronRight size={16}/></button><button aria-label="Recommencer" onClick={()=>{setStep(0);setPlaying(false)}} className="rounded-lg border p-2"><RotateCcw size={16}/></button><select aria-label="Vitesse" value={speed} onChange={e=>setSpeed(+e.target.value)} className="rounded-lg bg-[#25323d] p-2 text-xs"><option value={.5}>0.5×</option><option value={1}>1×</option><option value={1.5}>1.5×</option></select></div></div>
}
export function MedAtlasView({sources,materials,onOpenCourse,onRefresh}:{sources:Source[];materials:Material[];onOpenCourse:(id:string)=>void;onRefresh:()=>Promise<void>}){
 const data=sources.length?sources:demo;
 const modules=Array.from(new Set(data.map(s=>s.module))).sort();
 const [module,setModule]=useState(""),[group,setGroup]=useState(""),[selected,setSelected]=useState(""),[search,setSearch]=useState(""),[angle,setAngle]=useState(0),[zoom,setZoom]=useState(1);
 const [pairToken,setPairToken]=useState("");
 useEffect(()=>{try{const token=localStorage.getItem(atlasPairKey)??"";if(pairFormat.test(token))setPairToken(token)}catch{}},[]);
 const [showSource,setShowSource]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState("");
 const active=modules.includes(module)?module:modules.find(m=>/card/i.test(m))||modules[0]||"";
 const courses=useMemo(()=>data.filter(s=>s.module===active),[data,active]);
 const groups=useMemo(()=>atlasGroups(courses) as {name:string;items:Source[]}[],[courses]);
 const points=atlasPoints(groups.length,angle);
 const chosen=courses.find(s=>s.id===selected);
 const material=materials.find(m=>m.sourceId===selected&&m.mode==="medatlas");
 const query=atlasSearch(search.trim());
 const matches=(s:Source)=>atlasSearch(title(s)).includes(query);
 const focused=groups.find(g=>g.name===group);
 const shown=(query||!focused?groups:[focused]).flatMap((g)=>g.items.filter(matches).map(s=>({course:s,name:g.name})));
 const control="rounded-lg border border-white/10 bg-white/[.04] px-3 py-2 text-xs hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-teal-300";
 const chosenLabel=chosen?title(chosen):"Choisis une famille";
 function openGroup(name:string){
   setGroup(group===name?"":name);
   setSelected("");setShowSource(false);setError("");setNotice("");setSearch("");
 }
 async function plusRequest(body:unknown){
   const r=await fetch("/api/study",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
   const data=await r.json();
   if(!r.ok)throw Error(data.error||"Échange ChatGPT Plus indisponible.");
   return data;
 }
 async function pcRequest(path:string,data:unknown,token?:string){
   let response:Response;
   try{
     const init:RequestInit&{targetAddressSpace:string}={
       method:"POST",mode:"cors",credentials:"omit",cache:"no-store",referrerPolicy:"no-referrer",targetAddressSpace:"loopback",
       headers:{"Content-Type":"application/json",...(token?{Authorization:"Bearer "+token}:{})},
       body:JSON.stringify(data),signal:AbortSignal.timeout(145000),
     };
     const url=atlasBridgeUrl+path;
     let request:Request;
     try{request=new Request(url,init)}
     catch{
       // Older browsers may reject the newer address-space enum before sending a request.
       const {targetAddressSpace:_,...fallback}=init;
       request=new Request(url,fallback);
     }
     response=await fetch(request);
   }catch{throw Error("PC inaccessible. Ouvre LifeOS One-click et autorise l’accès local dans ton navigateur.")}
   if(response.status===401){
     try{localStorage.removeItem(atlasPairKey)}catch{}
     setPairToken("");
   }
   const result=await response.json();
   if(!response.ok)throw Error(result.error||"LifeOS Plus est indisponible sur ce PC.");
   return result;
 }
 async function pairPc(){
   setBusy(true);setError("");setNotice("");
   try{
     const paired=await pcRequest("/pair",{});
     if(typeof paired.token!=="string"||!pairFormat.test(paired.token))throw Error("Association du PC impossible.");
     try{localStorage.setItem(atlasPairKey,paired.token)}catch{}
     setPairToken(paired.token);
     setNotice("PC associé. La génération se lance maintenant en un clic.");
   }catch(e){setError((e as Error).message)}finally{setBusy(false)}
 }
 async function createOnPc(){
   if(!chosen||!pairToken||busy)return;
   setBusy(true);setError("");setNotice("ChatGPT Plus prépare l’animation de ce cours…");
   try{
     const job=await plusRequest({action:"exportPlusStudy",sourceId:chosen.id,mode:"medatlas"});
     const result=await pcRequest("/animation",job,pairToken);
     if(result?.mode!=="medatlas"||result.sourceId!==chosen.id||result.sourceHash!==job.sourceHash)throw Error("Ce résultat ne correspond pas au cours sélectionné.");
     await plusRequest({action:"importPlusStudy",result});
     await onRefresh();
     setNotice("Animation enregistrée dans ce chapitre.");
   }catch(e){setNotice("");setError((e as Error).message)}finally{setBusy(false)}
 }
 async function exportAnimation(){
   if(!chosen||chosen.id.startsWith("demo-"))return;
   setBusy(true);setError("");setNotice("");
   try{
     const job=await plusRequest({action:"exportPlusStudy",sourceId:chosen.id,mode:"medatlas"});
     const url=URL.createObjectURL(new Blob([JSON.stringify(job)],{type:"application/json"}));
     const a=document.createElement("a");a.href=url;a.download="lifeos-plus-demande-medatlas.json";a.click();
     setTimeout(()=>URL.revokeObjectURL(url),1000);
     setNotice("Demande téléchargée. Ouvre-la dans LifeOS Plus sur le PC.");
   }catch(e){setError((e as Error).message)}finally{setBusy(false)}
 }
 async function importAnimation(event:ChangeEvent<HTMLInputElement>){
   const file=event.target.files?.[0];event.target.value="";
   if(!file||!chosen)return;
   setBusy(true);setError("");setNotice("");
   try{
     if(file.size>250000)throw Error("Fichier de résultat trop volumineux.");
     let result;try{result=JSON.parse(await file.text())}catch{throw Error("Sélectionne le fichier JSON de résultat LifeOS Plus.")}
     if(result?.mode!=="medatlas"||result.sourceId!==chosen.id)throw Error("Ce résultat ne correspond pas à l’animation de ce cours.");
     await plusRequest({action:"importPlusStudy",result});
     await onRefresh();
     setNotice("Animation enregistrée dans ce chapitre.");
   }catch(e){setError((e as Error).message)}finally{setBusy(false)}
 }
 return <section aria-label="Atlas visuel MedAtlas" className="overflow-hidden rounded-3xl border border-[#29354a] bg-[#0b111d] text-[#e7f0f4]">
   <header className="border-b border-white/10 px-4 py-4 sm:px-6">
     <div className="flex flex-wrap items-center justify-between gap-2">
       <div><p className="text-[10px] font-semibold uppercase tracking-[.25em] text-teal-300">FMPT · Atlas visuel</p><h2 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">MedAtlas</h2></div>
       <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-slate-300">{sources.length?modules.length+" modules":"Démonstration · 6 exemples"}</span>
     </div>
     <div className="mt-3 flex flex-wrap gap-2" aria-label="Modules">
       {modules.map(m=><button key={m} type="button" aria-pressed={m===active} onClick={()=>{setModule(m);setGroup("");setSelected("");setSearch("");setAngle(0);setZoom(1);setShowSource(false);setError("");setNotice("")}} className={control+(m===active?" border-teal-300/60 bg-teal-300/10 text-teal-200":"")}>{m}</button>)}
     </div>
     {!sources.length&&<p className="mt-2 text-xs text-slate-400">Aucun support importé n’est disponible pour cette session.</p>}
   </header>
   <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-3 py-2 sm:px-5">
     <label className="flex min-w-44 flex-1 items-center gap-2 rounded-lg bg-white/5 px-3 text-slate-300">
       <Search size={15}/><input className="w-full bg-transparent py-2 text-sm outline-none" aria-label="Rechercher un cours" placeholder="Rechercher un cours…" value={search} onChange={e=>setSearch(e.target.value)}/>
     </label>
     <div className="flex flex-wrap items-center gap-1.5" aria-label="Commandes de la carte">
       <button type="button" className={control} aria-label="Tourner à gauche" onClick={()=>setAngle(a=>a-15)}>↺</button><button type="button" className={control} aria-label="Tourner à droite" onClick={()=>setAngle(a=>a+15)}>↻</button>
       <button type="button" className={control} aria-label="Zoom arrière" disabled={zoom===1} onClick={()=>setZoom(z=>Math.max(1,z-.25))}><ZoomOut size={15}/></button>
       <button type="button" className={control} aria-label="Zoom avant" disabled={zoom===2} onClick={()=>setZoom(z=>Math.min(2,z+.25))}><ZoomIn size={15}/></button>
       <button type="button" className={control} onClick={()=>{setAngle(0);setZoom(1);setGroup("");setSelected("");setSearch("");setShowSource(false);setError("");setNotice("")}}>Réinitialiser</button>
     </div>
   </div>
   <div className="grid min-w-0 lg:grid-cols-[minmax(0,1fr)_minmax(17rem,28%)]">
     <div className="min-w-0">
       <div className="max-h-[63svh] min-w-0 overflow-auto sm:max-h-[65svh]" style={{background:"radial-gradient(ellipse at center, #172941 0%, #0b111d 69%)"}}>
         <div className="mx-auto" style={{width:100*zoom+"%",maxWidth:"min("+660*zoom+"px, "+74*zoom+"svh)"}}>
           <svg viewBox="0 0 600 520" className="block w-full" aria-label={"Carte des cours de "+active}>
             <circle cx="300" cy="260" r="145" fill="none" stroke="#90a4d8" strokeOpacity=".13" strokeDasharray="1 6"/>
             <circle cx="300" cy="260" r="108" fill="none" stroke="#90a4d8" strokeOpacity=".10"/>
             {groups.map((g,i)=>{
               const {x,y}=points[i],c=colors[i%colors.length],selectedGroup=g.name===group;
               const n=query?g.items.filter(matches).length:g.items.length;
               const dimmed=(query&&!n)||(group&&!selectedGroup&&!query);
               const lines=labelLines(g.name);
               const dotX=300+(x-300)*.55,dotY=260+(y-260)*.55;
               return <g key={g.name} opacity={dimmed?.32:1} className="transition-opacity motion-reduce:transition-none">
                 <path d={`M300 260 Q ${300+(x-300)*.42} ${260+(y-260)*.15} ${x} ${y}`} stroke={c} strokeWidth={selectedGroup?2.5:1.35} strokeOpacity={selectedGroup?.87:.55} fill="none"/>
                 <circle cx={dotX} cy={dotY} r={selectedGroup?4:2.6} fill={c}/>
                 <g transform={`translate(${x} ${y})`} role="button" tabIndex={0} aria-pressed={selectedGroup} aria-label={g.name+", "+n+" cours"} onClick={()=>openGroup(g.name)}
                   onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();openGroup(g.name)}}} className="group cursor-pointer outline-none">
                   <rect x="-68" y="-25" width="136" height="50" rx="13" fill={selectedGroup?c:"#101c2d"} fillOpacity={selectedGroup?.22:1} stroke={c} strokeOpacity={selectedGroup?.95:.48} strokeWidth={selectedGroup?1.7:1} className="group-hover:stroke-[2.5] group-focus-visible:stroke-[3]"/>
                   <text textAnchor="middle" fill={selectedGroup?"#fff":c} fontSize="13" fontWeight="650" pointerEvents="none">
                    {lines.map((l,j)=><tspan key={j} x="0" y={lines.length===1?-1:-7+j*13}>{l}</tspan>)}
                   </text>
                   <text x="0" y={lines.length===1?14:19} textAnchor="middle" fill="#c3cde2" fontSize="9" pointerEvents="none">{n} cours</text>
                 </g>
               </g>;
             })}
             <circle cx="300" cy="260" r="70" fill="#102031" stroke="#384f68" strokeWidth="1.25"/>
             <circle cx="300" cy="260" r="62" fill="none" stroke="#71d3cc" strokeOpacity=".18"/>
             <foreignObject x="273" y="214" width="54" height="52" pointerEvents="none"><div className="flex justify-center text-teal-200"><Organ module={active}/></div></foreignObject>
             <text x="300" y="274" textAnchor="middle" fill="#f1f5ff" fontSize="14" fontWeight="700">{short(active,17)}</text>
             <text x="300" y="292" textAnchor="middle" fill="#aab8d0" fontSize="10.5">{courses.length} cours</text>
           </svg>
         </div>
       </div>
       <div className="flex flex-wrap justify-center gap-1.5 px-3 pb-2 lg:hidden" aria-label="Familles de cours">
         {groups.map(g=><button key={g.name} type="button" aria-pressed={g.name===group} className={control+(g.name===group?" border-teal-300/60 bg-teal-300/10":"")} onClick={()=>openGroup(g.name)}>{g.name}</button>)}
       </div>
       <p className="px-4 pb-3 text-center text-xs text-slate-400">Choisis une famille dans la carte pour voir ses chapitres.</p>
     </div>
     <aside aria-label="Chapitres du module" className="min-w-0 border-t border-white/10 bg-[#101827] p-3 sm:p-4 lg:border-l lg:border-t-0">
       <div className="flex flex-wrap items-center justify-between gap-1">
         <p className="text-[10px] font-semibold uppercase tracking-[.18em] text-teal-300">{query?"Résultats":focused?.name??"Vue d’ensemble"}</p>
         {(focused||query)&&<button type="button" className="text-xs text-slate-300 underline underline-offset-2" onClick={()=>{setGroup("");setSearch("");setSelected("");setShowSource(false);setError("");setNotice("")}}>Tout afficher</button>}
       </div>
       <h3 className="mt-2 break-words text-lg font-semibold">{chosenLabel}</h3>
       {chosen?<div className="mt-2 space-y-2">
         <p className="text-xs text-slate-400">{chosen.pageCount?chosen.pageCount+" pages importées":"Exemple de navigation"}</p>
         {!chosen.id.startsWith("demo-")&&<>
           <div className="flex flex-wrap gap-2"><button className={control} onClick={()=>onOpenCourse(chosen.id)}>Ouvrir le cours</button><button className={control} onClick={()=>setShowSource(v=>!v)}>Source</button></div>
           {showSource&&<StudyCoursePages id={chosen.id} key={chosen.id}/>}
           {!material&&<>
             <button type="button" className="w-full rounded-xl border border-teal-200/30 bg-teal-200/10 p-2.5 text-sm font-semibold text-teal-100 disabled:opacity-50" disabled={busy} onClick={pairToken?createOnPc:pairPc}>
               {busy?"En cours…":pairToken?"Générer avec ChatGPT Plus":"Associer ce PC"}
             </button>
             <p className="text-xs text-slate-400">{pairToken?"Seul le cours sélectionné est envoyé à ChatGPT Plus. Aucun appel API payant.":"Une seule fois : autorise l’accès local dans le navigateur et confirme sur Windows."}</p>
             <details className="text-xs text-slate-400">
               <summary className="cursor-pointer">Transfert manuel</summary>
               <div className="mt-2 space-y-2">
                 <button type="button" className={control} disabled={busy} onClick={exportAnimation}>Télécharger la demande ChatGPT Plus</button>
                 <p>Ouvre la demande dans LifeOS Plus sur Windows.</p>
                 <label className="block">Importer le résultat<input type="file" className="mt-1 block w-full" accept=".json,application/json" disabled={busy} onChange={importAnimation}/></label>
               </div>
             </details>
           </>}
           {notice&&<p role="status" className="text-xs text-teal-200">{notice}</p>}
           {error&&<p role="alert" className="text-sm text-rose-300">{error}</p>}
           {material&&Array.isArray(material.content)&&<Motion key={material.id} scenes={material.content}/>}
         </>}
       </div>:<p className="mt-1 text-sm text-slate-400">Sélectionne une famille ou cherche un titre pour ouvrir un cours.</p>}
       <div className="mt-4 border-t border-white/10 pt-3">
         <p className="text-xs text-slate-400">{shown.length} {shown.length===1?"chapitre":"chapitres"}</p>
         <div className="mt-2 max-h-64 space-y-1 overflow-y-auto lg:max-h-[35svh]">
           {shown.map(({course,name})=><button type="button" key={course.id} aria-current={selected===course.id?"true":undefined}
             onClick={()=>{setSelected(course.id);setGroup(name);setShowSource(false);setError("");setNotice("")}}
             className={"flex w-full items-start gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-white/10 "+(selected===course.id?"bg-white/10 text-teal-100":"text-slate-200")}>
             <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{background:colors[groups.findIndex(g=>g.name===name)%colors.length]}}/><span className="break-words">{title(course)}</span></button>)}
         </div>
       </div>
     </aside>
   </div>
 </section>
}
