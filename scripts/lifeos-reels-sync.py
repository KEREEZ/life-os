"""Collect a dedicated Reel collection and transfer bounded text to LifeOS."""
import argparse
import json
import os
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

SITE = "https://life-os-iad6.vercel.app/api/reels"
def read(path):
    return json.loads(path.read_text(encoding="utf-8"))
def within(path, root):
    path = Path(path).resolve()
    if not path.is_relative_to(root.resolve()):
        raise ValueError("Unexpected path outside the local run")
    return path
def records(run):
    manifest = read(run / "collection_manifest.json")
    analysis = run / "analysis"
    output = []
    for row in manifest:
        code = row.get("code", "")
        if not re.fullmatch(r"[A-Za-z0-9_-]{5,30}", code):
            raise ValueError("Invalid reel code")
        position = int(row["collection_position"])
        pk = str(row["pk"])
        if not pk.isdigit():
            raise ValueError("Invalid reel ID")
        meta = read(analysis / f"{position:02d}_{pk}" / "manifest.json")
        status = meta.get("transcription_status")
        if status not in ("local_whisper_base", "no_audio"):
            raise ValueError("Incomplete analysis")
        transcript = ""
        if status == "local_whisper_base":
            transcript = within(meta["transcript_path"], analysis).read_text(encoding="utf-8")[:20000]
        output.append({"code":code,"caption":str(row.get("caption") or "")[:10000],
                       "transcript":transcript,"transcriptionStatus":status})
    return output

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        raise ValueError("Unexpected redirect")

def upload(items, token):
    opener = urllib.request.build_opener(NoRedirect())
    for offset in range(0, len(items), 5):
        body = json.dumps({"action":"import","items":items[offset:offset+5]}, ensure_ascii=False).encode("utf-8")
        req = urllib.request.Request(SITE, data=body, headers={"Content-Type":"application/json","Authorization":"Bearer "+token}, method="POST")
        with opener.open(req, timeout=60) as res:
            if res.geturl() != SITE:
                raise ValueError("Unexpected destination")
            result = json.load(res)
            if not isinstance(result.get("added"), int) or not isinstance(result.get("duplicates"), int):
                raise ValueError("Import not verified")
            print("LifeOS:", result["added"], "added,", result["duplicates"], "already present")

def main():
    p=argparse.ArgumentParser()
    p.add_argument("--upstream",type=Path,required=True)
    p.add_argument("--config",type=Path,required=True)
    p.add_argument("--dry-run",action="store_true")
    args=p.parse_args()
    config=read(args.config)
    root=Path(config["research_root"]).resolve()
    python=config["python"]
    upstream=args.upstream.resolve() / "scripts"
    token=os.environ.get("LIFEOS_REEL_IMPORT_KEY","")
    if not args.dry_run and not re.fullmatch(r"reels_[a-f0-9]{64}",token):
        raise SystemExit("A scoped LifeOS Reel import key is required.")
    # Never expose the scoped key to third-party collector/transcriber processes.
    child_env={k:v for k,v in os.environ.items() if k!="LIFEOS_REEL_IMPORT_KEY"}
    def command(*parts):
        subprocess.run([python,*map(str,parts)],check=True,env=child_env)
    collect=[upstream/"collect_new_reels.py","--config",args.config,"--max-new","5"]
    if args.dry_run:
        command(*collect,"--dry-run")
        return
    try:
        command(*collect)
    except subprocess.CalledProcessError:
        print("Collection stopped; existing local runs will still be processed.")
    for manifest in sorted((root/"runs").glob("*/collection_manifest.json")):
        run=manifest.parent
        receipt=run/"lifeos-imported.json"
        if receipt.exists():
            continue
        analysis=run/"analysis"
        try:
            if not (analysis/"analysis_manifest.json").exists() or len(read(analysis/"analysis_manifest.json"))!=len(read(manifest)):
                command(upstream/"analyze_collection.py",manifest,"--out-dir",analysis,"--model-dir",config["model_dir"],"--max-frames","4")
            items=records(run)
            upload(items,token)
            receipt.write_text(json.dumps({"imported":len(items)}),encoding="utf-8")
        except (OSError,ValueError,KeyError,subprocess.CalledProcessError) as e:
            print("Run pending:",run.name,type(e).__name__)
if __name__=="__main__":
    main()
