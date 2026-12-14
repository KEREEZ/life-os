"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";

import { StudyGlossary } from "./study-glossary";

export function StudyCoursePages({id}:{id:string}) {
  const [index,setIndex]=useState(0);
  const q=useQuery({
    queryKey:["study-course-pages",id],
    queryFn:async()=>{
      const r=await fetch("/api/study?viewSource="+encodeURIComponent(id));
      if(!r.ok)throw Error("Support indisponible");
      return r.json() as Promise<{path:string;pages:{page:number;text:string}[]}>;
    },
  });
  if(q.isPending)return <p role="status" className="text-sm text-muted-foreground">Ouverture du cours…</p>;
  if(q.isError||!q.data.pages.length)return <p role="alert" className="text-sm text-destructive">Ce support n’est plus disponible.</p>;
  const page=q.data.pages[index];
  return <section className="space-y-3 rounded-xl border border-border bg-background p-4" aria-label="Texte du support importé">
    <h2 className="font-semibold break-words">{q.data.path.split("/").pop()}</h2>
    <div className="flex flex-wrap items-center gap-2">
      <Button size="sm" variant="outline" disabled={index===0} onClick={()=>setIndex(i=>i-1)}>Précédente</Button>
      <span className="text-sm text-muted-foreground">Page {page.page} · {index+1}/{q.data.pages.length}</span>
      <Button size="sm" variant="outline" disabled={index+1>=q.data.pages.length} onClick={()=>setIndex(i=>i+1)}>Suivante</Button>
    </div>
    <StudyGlossary key={index}><div className="whitespace-pre-wrap break-words text-sm leading-relaxed">{page.text.trim()||"Pas de texte extrait sur cette page."}</div></StudyGlossary>
  </section>;
}
