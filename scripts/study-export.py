"""Read-only local course exporter. Run on Windows; never modifies source files."""
import argparse, json
from pathlib import Path

def export(root, output):
    from pypdf import PdfReader
    root=Path(root).resolve()
    output=Path(output).resolve()
    output.mkdir(parents=True,exist_ok=True)
    for file in sorted(root.rglob("*")):
        if not file.is_file() or file.suffix.lower() not in {".pdf",".txt",".md"}: continue
        try:
            if not file.resolve().is_relative_to(root): continue
            pages=[{"page":i+1,"text":p.extract_text() or ""} for i,p in enumerate(PdfReader(file).pages)] if file.suffix.lower()==".pdf" else [{"page":1,"text":file.read_text(encoding="utf-8-sig")}]
            if not any(p["text"].strip() for p in pages):
                print("OCR required:",file);continue
            import hashlib
            rel=file.relative_to(root).as_posix()
            dest=output/(hashlib.sha256(rel.encode()).hexdigest()+".json")
            dest.write_text(json.dumps({"path":rel,"pages":pages},ensure_ascii=False),encoding="utf-8")
            print("Exported:",rel)
        except Exception as e: print("Skipped:",file,e)
if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--root",default=r"K:\Desktop\Revision S5")
    parser.add_argument("--out",required=True)
    args=parser.parse_args()
    export(args.root,args.out)
