"use client";

import {useEffect,useRef,useState,type ReactNode} from "react";
import {createPortal} from "react-dom";
import {glossaryLicense,glossarySource,lookupSigle} from "@/lib/study/glossary.mjs";

type Entry=NonNullable<ReturnType<typeof lookupSigle>>;
type Selection={entry:Entry;rect:DOMRect};

function sigleAtPoint(root:HTMLElement,x:number,y:number) {
  const caret=document.caretPositionFromPoint?.(x,y);
  const range=caret?null:document.caretRangeFromPoint?.(x,y);
  const node=caret?.offsetNode??range?.startContainer;
  const offset=caret?.offset??range?.startOffset;
  if(!node||node.nodeType!==Node.TEXT_NODE||!root.contains(node)||offset===undefined)return null;
  const value=node.textContent??"";
  const match=[...value.matchAll(/\S+/g)].find(m=>offset>=m.index&&offset<=m.index+m[0].length);
  return match?lookupSigle(match[0]):null;
}

function Definition({entry}:{entry:Entry}) {
  return <>
    <h3 className="font-semibold">{entry.sigle}</h3>
    <ul className="mt-1 space-y-1">{entry.definitions.map(definition=><li key={definition}>{definition}</li>)}</ul>
    <p className="mt-2 text-xs text-muted-foreground">
      Le sens dépend du contexte. Source : <a className="underline" href={glossarySource} target="_blank" rel="noreferrer">Wikipédia</a> · <a className="underline" href={glossaryLicense} target="_blank" rel="noreferrer">CC BY-SA 4.0</a>.
    </p>
  </>;
}

export function StudyGlossary({children}:{children:ReactNode}) {
  const text=useRef<HTMLDivElement>(null);
  const [selection,setSelection]=useState<Selection|null>(null);
  const held=useRef<{x:number;y:number;timer:number}|null>(null);
  const touchLookup=useRef(false);
  function cancelHold(){
    if(held.current)window.clearTimeout(held.current.timer);
    held.current=null;
  }
  function showTouchSigle(x:number,y:number){
    const entry=text.current&&sigleAtPoint(text.current,x,y);
    if(!entry)return false;
    touchLookup.current=true;
    setSelection({entry,rect:new DOMRect(x,y)});
    return true;
  }
  const [query,setQuery]=useState("");
  const [searched,setSearched]=useState("");
  const manual=lookupSigle(searched);
  useEffect(()=>{
    function update() {
      const selected=window.getSelection();
      if(!selected||selected.isCollapsed||!text.current?.contains(selected.anchorNode)||!text.current.contains(selected.focusNode)){
        if(!touchLookup.current)setSelection(null);
        return;
      }
      const entry=lookupSigle(selected.toString());
      setSelection(entry ? {entry,rect:selected.getRangeAt(0).getBoundingClientRect()} : null);
    }
    function dismiss(event?:Event){
      if(event?.target instanceof Element&&event.target.closest("[data-study-glossary-panel]"))return;
      touchLookup.current=false;
      setSelection(null);
    }
    function escape(event:KeyboardEvent){if(event.key==="Escape")dismiss()}
    document.addEventListener("selectionchange",update);
    document.addEventListener("keydown",escape);
    window.addEventListener("scroll",dismiss,true);
    window.addEventListener("resize",dismiss);
    return ()=>{
      if(held.current)window.clearTimeout(held.current.timer);
      document.removeEventListener("selectionchange",update);
      document.removeEventListener("keydown",escape);
      window.removeEventListener("scroll",dismiss,true);
      window.removeEventListener("resize",dismiss);
    };
  },[]);
  const anchor=selection?.rect;
  const touch=anchor&&window.matchMedia("(pointer: coarse)").matches;
  const above=anchor&&anchor.top>Math.min(200,window.innerHeight/2);
  const room=anchor&&(above?anchor.top:window.innerHeight-anchor.bottom);
  return <>
    <details className="mb-3 rounded-lg border border-border p-2 text-sm print:hidden">
      <summary className="cursor-pointer font-medium">Sigles médicaux</summary>
      <p className="my-2 text-xs text-muted-foreground">Sélectionne un sigle dans le texte (appui long sur mobile), ou cherche-le ici.</p>
      <form className="flex flex-wrap gap-2" onSubmit={event=>{event.preventDefault();setSearched(query.trim())}}>
        <input aria-label="Sigle à rechercher" maxLength={80} value={query} onChange={event=>setQuery(event.target.value)} placeholder="Ex. ECG" className="min-w-0 rounded-md border border-border bg-background px-2 py-1"/>
        <button className="rounded-md border border-border px-2 py-1" type="submit">Définir</button>
      </form>
      <div className="mt-2" aria-live="polite">{manual?<Definition entry={manual}/>:searched?<p>Sigle absent du glossaire.</p>:null}</div>
    </details>
    <div ref={text} className="select-text"
      onTouchStart={event=>{
        cancelHold();
        touchLookup.current=false;
        setSelection(null);
        if(event.touches.length!==1)return;
        const {clientX:x,clientY:y}=event.touches[0];
        held.current={x,y,timer:window.setTimeout(()=>showTouchSigle(x,y),500)};
      }}
      onTouchMove={event=>{
        const from=held.current,point=event.touches[0];
        if(!point||from&&Math.hypot(point.clientX-from.x,point.clientY-from.y)>10)cancelHold();
      }}
      onTouchEnd={cancelHold} onTouchCancel={cancelHold}
      onContextMenu={event=>{
        if(window.matchMedia("(pointer: coarse)").matches&&showTouchSigle(event.clientX,event.clientY))event.preventDefault();
      }}>{children}</div>
    {selection&&anchor&&createPortal(
      <aside data-study-glossary-panel aria-label="Définition du sigle" className="fixed z-[70] overflow-auto overscroll-contain rounded-xl border border-border bg-popover p-3 text-sm text-popover-foreground shadow-xl print:hidden"
        style={touch?{left:12,right:12,bottom:"calc(12px + env(safe-area-inset-bottom))",maxHeight:"32dvh"}:{
          width:"min(22rem, calc(100vw - 16px))",
          left:Math.max(8,Math.min(anchor.left,window.innerWidth-360)),
          ...(above?{bottom:window.innerHeight-anchor.top+6}:{top:anchor.bottom+6}),
          maxHeight:Math.max(58,(room??0)-14),
        }}
        onPointerDown={event=>{if((event.target as HTMLElement).closest("a,button"))event.preventDefault()}}>
        <button type="button" className="float-right ml-2 rounded px-2 text-lg" aria-label="Fermer la définition" onClick={()=>{touchLookup.current=false;setSelection(null)}}>×</button>
        <div aria-live="polite"><Definition entry={selection.entry}/></div>
      </aside>,document.body)}
  </>;
}
