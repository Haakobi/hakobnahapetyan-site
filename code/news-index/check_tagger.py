"""Check the tagger against your own labels: export 50 headlines, label them, compare."""
import csv
import sys
from collections import Counter

from news_index import TONES, connect


def export_sample(db, path="labels.csv", n=50):
    # story ids are hashes, so ordering by them gives a fixed, shuffled sample
    rows = db.execute("""SELECT h.story_id, h.title FROM headlines h
        JOIN tags t ON t.story_id = h.story_id WHERE h.id = h.story_id
        ORDER BY h.story_id LIMIT ?""", (n,)).fetchall()
    with open(path, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["story_id", "title", "asset", "event_type", "tone"])
        w.writerows([sid, title, "", "", ""] for sid, title in rows)
    return len(rows)


def evaluate(db, path="labels.csv"):
    human = {r["story_id"]: r for r in csv.DictReader(open(path)) if r["tone"]}
    model = {sid: {"asset": a, "event_type": e, "tone": t} for sid, a, e, t in
             db.execute("SELECT story_id, asset, event_type, tone FROM tags")}
    ids = [i for i in human if i in model]
    report = {"n": len(ids)}
    for field in ("asset", "event_type", "tone"):
        report[field] = sum(human[i][field].strip().upper() == model[i][field].upper()
                            for i in ids) / len(ids)
    confusion = Counter((human[i]["tone"], model[i]["tone"]) for i in ids)
    misses = [(human[i]["event_type"], model[i]["event_type"], human[i]["title"])
              for i in ids if human[i]["event_type"] != model[i]["event_type"]]
    return report, confusion, misses


if __name__ == "__main__":
    db = connect()
    if sys.argv[1:] == ["export"]:
        print(f"wrote {export_sample(db)} rows to labels.csv")
        sys.exit()
    report, confusion, misses = evaluate(db)
    print(report)
    print("tone, rows = you, columns = model:", *TONES)
    for h in TONES:
        print(f"{h:>9}", *(f"{confusion[(h, m)]:>8}" for m in TONES))
    for you, mod, title in misses:
        print(f"you={you:<20} model={mod:<20} {title[:60]}")
