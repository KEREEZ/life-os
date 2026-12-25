"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, CalendarDays, Clock3, GraduationCap } from "lucide-react";
import { useItems, useUpdateItem } from "@/lib/hooks";
import { useLifeOS } from "@/store/life-os";
import { relativeStudyPath, reviewStudyPatch, selectNextStudy, studySupport } from "@/lib/study/next-lesson.mjs";
import { Button } from "@/components/ui/button";

type LookupSource = {id:string;path:string;pageCount:number};
const warnings:Record<string,string> = {
  "not-imported":"Le fichier est indiqué dans le planning, mais aucune copie correspondante n’est importée dans Study.",
  "unlinked":"Aucun support n’est relié à ce créneau.",
  "ocr":"Ce support demande une reconnaissance de texte (OCR) avant de pouvoir être lu ici.",
  "unsupported":"Ce format doit être converti avant de pouvoir être lu dans Study.",
};

export function NextStudyLesson({projectId}:{projectId:string}) {
  const {data,isPending,isError}=useItems({project:projectId,type:"task,event",status:"active,in_progress",limit:"500"});
  const {openStudySource,openItemDetail}=useLifeOS();
  const update=useUpdateItem();
  const [feedback,setFeedback]=useState<{text:string;error?:boolean}|null>(null);
  const next=selectNextStudy(data?.items);
  const path=relativeStudyPath(next?.metadata.sourcePath);
  const lookup=useQuery({
    queryKey:["study-source-lookup",path],
    enabled:!!path && /\.(pdf|pptx|ppt|pptm|docx|txt|md)$/i.test(path),
    queryFn:async()=>{
      const r=await fetch("/api/study?lookup="+encodeURIComponent(path!),{cache:"no-store"});
      if(!r.ok)throw Error("Vérification impossible");
      return r.json() as Promise<{source:LookupSource|null}>;
    },
  });
  if (isPending) return null;
  if (!next&&!feedback&&!isError)return null;
  if (!next)return <p className="text-sm text-muted-foreground" role="status">{feedback?.text??"Le planning de révision n’a pas pu être chargé."}</p>;
  const lesson=next.lesson;
  const support=studySupport(lesson,lookup.data?.source);
  const waiting=lookup.fetchStatus==="fetching"&&!lookup.data;
  const note=waiting?"Vérification du support…":lookup.isError?"Le support n’a pas pu être vérifié.":warnings[support.status];
  const fmt=(date:string, options:Intl.DateTimeFormatOptions)=>new Intl.DateTimeFormat("fr-FR",options).format(new Date(date));
  const timezone=typeof next.metadata.timezone==="string"?next.metadata.timezone:"UTC";
  let schedule="";
  try{
    const localDay=next.metadata.studyDate, localStart=next.metadata.localStart;
    if(/^\d{4}-\d{2}-\d{2}$/.test(localDay??"")&&/^\d{2}:\d{2}$/.test(localStart??"")){
      schedule=fmt(localDay+"T12:00:00Z",{timeZone:"UTC",weekday:"short",day:"numeric",month:"short"})+" · "+localStart;
    }else schedule=fmt(lesson.scheduledAt,{timeZone:timezone,weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
  }catch{/* optional display */}
  function updateProgress(action:"review"|"done") {
    setFeedback(null);
    update.mutate(reviewStudyPatch(lesson,action),{
      onSuccess:()=>setFeedback({text:action==="done"?"Cours marqué terminé.":"Cours marqué à revoir, sans déplacer le créneau."}),
      onError:()=>setFeedback({text:"Modification non enregistrée. Réessaie.",error:true}),
    });
  }
  return (
    <section aria-label="Prochain cours" className="space-y-4 rounded-2xl border border-indigo-500/25 bg-indigo-500/5 p-4 sm:p-5">
      <div className="space-y-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-indigo-600 dark:text-indigo-300"><GraduationCap size={17}/> Prochain cours</p>
        <h2 className="text-lg font-semibold leading-snug">{lesson.title}</h2>
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          {schedule&&<span className="inline-flex items-center gap-1.5"><CalendarDays size={14}/>{schedule}</span>}
          {Number.isFinite(next.metadata.estimatedMinutes)&&<span className="inline-flex items-center gap-1.5"><Clock3 size={14}/>{next.metadata.estimatedMinutes} min</span>}
          {next.exam&&<span>Examen · {fmt(next.exam.scheduledAt??next.exam.startDate,{timeZone:"Africa/Casablanca",day:"numeric",month:"short"})}</span>}
          {next.overdue&&<span>À rattraper</span>}
          {next.reviewCount>0&&<span>{next.reviewCount} à revoir</span>}
        </div>
        {support.source?<p className="text-sm text-muted-foreground">Support prêt · {support.source.pageCount} pages importées</p>:
          note&&<p className="text-sm text-muted-foreground" role="status">{note}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        {support.source?<Button onClick={()=>openStudySource(support.source!.id)}><BookOpen size={16}/> Commencer le cours</Button>:
          <Button variant="outline" onClick={()=>openItemDetail(lesson.id)}>Voir le créneau</Button>}
        <Button variant="outline" disabled={update.isPending} onClick={()=>updateProgress("done")}>Marquer terminé</Button>
        <Button variant="outline" disabled={update.isPending||next.metadata.studyNeedsReview===true} onClick={()=>updateProgress("review")}>À revoir</Button>
      </div>
      {feedback&&<p className={feedback.error?"text-sm text-destructive":"text-sm text-muted-foreground"} role={feedback.error?"alert":"status"}>{feedback.text}</p>}
    </section>
  );
}
