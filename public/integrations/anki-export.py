"""Read AnkiConnect statistics locally and export one LifeOS JSON snapshot.

Open Anki Desktop with AnkiConnect installed; run this file with Python 3.
No cards, note text, passwords or authentication tokens are exported.
"""
import datetime
import json
from pathlib import Path
import urllib.request


def anki(action, params=None):
    payload = {"action": action, "version": 6}
    if params is not None:
        payload["params"] = params
    request = urllib.request.Request("http://127.0.0.1:8765", json.dumps(payload).encode(), {"Content-Type": "application/json"})
    with urllib.request.urlopen(request, timeout=15) as response:
        data = json.load(response)
    if data.get("error"):
        raise RuntimeError(data["error"])
    return data["result"]


def export():
    names = anki("deckNames")
    stats = anki("getDeckStats", {"decks": names})
    decks = [{"name": d["name"], "new": d["new_count"], "learning": d["learn_count"], "review": d["review_count"], "total": d["total_in_deck"]} for d in stats.values()]
    today = datetime.date.today().isoformat()
    snapshot = {"source": "anki", "date": today, "decks": decks, "reviewedToday": anki("getNumCardsReviewedToday")}
    output = Path.cwd() / f"lifeos-anki-{today}.json"
    with output.open("w", encoding="utf-8") as stream:
        json.dump(snapshot, stream, ensure_ascii=False, indent=2)
    print(f"Saved {output}. Upload it in LifeOS → Personal metrics.")


if __name__ == "__main__":
    try:
        export()
    except Exception as error:
        raise SystemExit(f"Could not export: {error}. Open Anki with AnkiConnect and try again.")
