#!/usr/bin/env python3
"""Generate the glossary from the pinned French Wikipedia revision (requires lxml)."""
import json
from pathlib import Path
import re
import string
import sys
from urllib.request import Request, urlopen

from lxml import html

REVISION = "242269066"
SOURCE = f"https://fr.wikipedia.org/w/index.php?oldid={REVISION}"
LICENSE = "https://creativecommons.org/licenses/by-sa/4.0/"
SECTIONS = ["Symboles", "Chiffres", "Lettres_grecques", *string.ascii_uppercase]
ROOT = Path(__file__).resolve().parents[1]
# Wikipedia entries sometimes use a parenthesis for a spelling, a second sigle, or an English name.
ALIASES = {
    "γ (gamma)": ["γ", "gamma"],
    "γGT (gamma-GT)": ["γGT", "gamma-GT"],
    "Φ (phi)": ["Φ", "phi"],
    "Σ (sigma)": ["Σ", "sigma"],
    "FFI (FFE)": ["FFI", "FFE"],
    "ISRS (IRSS)": ["ISRS", "IRSS"],
    "MDS (ou SMD)": ["MDS", "SMD"],
    "AC ou ACR": ["AC", "ACR"],
}


def clean(text):
    return " ".join(text.split())


def build(raw):
    if f'"wgRevisionId":{REVISION}' not in raw.decode("utf-8"):
        raise ValueError("Unexpected Wikipedia revision")
    page = html.fromstring(raw.decode("utf-8"))
    for ref in page.xpath('//sup[contains(concat(" ",normalize-space(@class)," ")," reference ")]'):
        ref.drop_tree()
    entries = {}
    counts = {}
    for label in SECTIONS:
        heading, = page.xpath('//h2[@id=$label]', label=label)
        section = next(heading.iterancestors("section"))
        rows = section.xpath("./ul/li")
        if not rows:
            raise ValueError(f"No entries in {label}")
        counts[label] = len(rows)
        for row in rows:
            text = clean(row.text_content())
            if ":" in text:
                key, definition = text.split(":", 1)
            elif text.startswith("GxPx = "):
                key, definition = text.split("=", 1)
            elif text.startswith("SAHA "):
                key, definition = text.split(" ", 1)
            else:
                raise ValueError(f"Unparsed glossary entry: {text}")
            key, definition = key.strip(), definition.strip()
            if not key:
                raise ValueError(f"Empty glossary key: {text}")
            if not definition:
                definition = "Aucune définition indiquée dans la source."
            parts = ALIASES.get(key) or [
                re.sub(r"\s+\((?!\+\))[^)]*\)$", "", part).strip()
                for part in re.split(r"\s+ou\s+|\s+/\s+|,\s*", key)
            ]
            for alias in dict.fromkeys([key, *parts]):
                definitions = entries.setdefault(alias, [])
                if definition not in definitions:
                    definitions.append(definition)
    return {
        "revision": REVISION, "source": SOURCE, "license": LICENSE,
        "counts": counts, "entries": dict(sorted(entries.items())),
    }


if __name__ == "__main__":
    if len(sys.argv) > 1:
        raw = Path(sys.argv[1]).read_bytes()
    else:
        with urlopen(Request(SOURCE, headers={"User-Agent": "LifeOS-Study-Glossary/1.0 (github.com/KEREEZ/life-os)"}), timeout=20) as response:
            raw = response.read()
    data = build(raw)
    destination = ROOT / "src/lib/study/glossary-wikipedia.json"
    destination.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print(f"{sum(data['counts'].values())} entries in {len(data['counts'])} sections; {len(data['entries'])} lookup keys")
