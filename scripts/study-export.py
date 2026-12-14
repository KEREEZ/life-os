"""Read-only course synchronizer; uploads extracted course text only to LifeOS."""
import argparse, getpass, hashlib, json, os, time, urllib.request
from pathlib import Path

def extract(file):
    if file.suffix.lower()==".pdf":
        from pypdf import PdfReader
        return [{"page":i+1,"text":p.extract_text() or ""} for i,p in enumerate(PdfReader(file).pages)]
    if file.suffix.lower()==".docx":
        from docx import Document
        return [{"page":1,"text":"\n".join(p.text for p in Document(file).paragraphs)}]
    if file.suffix.lower()==".pptx":
        from pptx import Presentation
        return [{"page":i+1,"text":"\n".join(s.text for s in slide.shapes if s.has_text_frame)} for i,slide in enumerate(Presentation(file).slides)]
    return [{"page":1,"text":file.read_text(encoding="utf-8-sig")}]

def sync(root, output, token, state):
    root=Path(root).resolve()
    if not root.is_dir(): raise ValueError("Course folder not found")
    if output: Path(output).mkdir(parents=True,exist_ok=True)
    for file in sorted(root.rglob("*")):
        if not file.is_file() or file.suffix.lower() not in {".pdf",".txt",".md",".docx",".pptx"}: continue
        try:
            if not file.resolve().is_relative_to(root): continue
            rel=file.relative_to(root).as_posix()
            fingerprint=hashlib.sha256(file.read_bytes()).hexdigest()
            if state.get(rel)==fingerprint: continue
            pages=extract(file)
            if not any(p["text"].strip() for p in pages):
                print("OCR required:",rel);continue
            src={"path":rel,"pages":pages}
            if output:
                dest=Path(output)/(hashlib.sha256(rel.encode()).hexdigest()+".json")
                dest.write_text(json.dumps(src,ensure_ascii=False),encoding="utf-8")
            if token:
                req=urllib.request.Request("https://life-os-iad6.vercel.app/api/study",data=json.dumps({"action":"import","source":src}).encode(),headers={"Content-Type":"application/json","Authorization":"Bearer "+token},method="POST")
                with urllib.request.urlopen(req,timeout=60) as res:
                    if res.status!=200: raise ValueError("Sync rejected")
            state[rel]=fingerprint
            print("Synced:",rel,flush=True)
        except Exception as e: print("Skipped:",file,e,flush=True)
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--root",default=r"K:\Desktop\Revision S5")
    parser.add_argument("--out",help="Optional local JSON export folder")
    parser.add_argument("--upload",action="store_true",help="Send extracted course text to LifeOS")
    parser.add_argument("--watch",action="store_true",help="Check for new/modified files every 60 seconds")
    args=parser.parse_args()
    if not args.out and not args.upload:parser.error("Select --out or --upload")
    token=(os.environ.get("LIFEOS_STUDY_TOKEN") or getpass.getpass("Study import key: ")) if args.upload else None
    state={}
    while True:
        sync(args.root,args.out,token,state)
        if not args.watch: break
        time.sleep(60)
