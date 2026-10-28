"""Real feeds, real dedupe, real SQLite. The LLM is a fake that returns valid JSON."""
import csv
import json
import os
import time
from types import SimpleNamespace

import check_tagger
import news_index as ni


class FakeTagger:
    """Returns schema-valid JSON for whatever headlines it is sent."""
    def __init__(self):
        self.messages, self.calls = self, []

    def create(self, **kw):
        self.calls.append(kw)
        lines = kw["messages"][0]["content"].splitlines()
        items = []
        for line in lines:
            i, title = line.split(". ", 1)
            asset = "BTC" if "bitcoin" in title.lower() else "MARKET"
            items.append({"id": int(i), "asset": asset, "event_type": "other",
                          "tone": "neutral", "confidence": 0.8})
        text = json.dumps({"items": items})
        return SimpleNamespace(stop_reason="end_turn",
                               content=[SimpleNamespace(type="text", text=text)],
                               usage=SimpleNamespace(input_tokens=0, output_tokens=0))


t0 = time.time()
raw = ni.fetch_all()
per_feed = {}
for it in raw:
    per_feed[it["source"]] = per_feed.get(it["source"], 0) + 1
print(f"fetched {len(raw)} headlines in {time.time() - t0:.1f}s: {per_feed}")
assert len(per_feed) == len(ni.FEEDS), "a feed returned nothing"

items = ni.assign_stories(raw)
stories = {}
for it in items:
    stories.setdefault(it["story_id"], []).append(it)
multi = [v for v in stories.values() if len({x["source"] for x in v}) > 1]
print(f"after URL dedupe: {len(items)}, stories: {len(stories)}, cross-feed stories: {len(multi)}")
for group in multi[:5]:
    for x in group:
        print(f"  [{x['source']}] {x['title']}")
    print()

# dedupe unit check
a = {"source": "x", "title": "SEC approves spot Solana ETF filings", "url": "u1", "published_utc": "2026-10-27T10:00:00Z"}
b = {"source": "y", "title": "SEC Approves Spot Solana ETF Filings, Says Report", "url": "u2", "published_utc": "2026-10-27T12:00:00Z"}
c = {"source": "z", "title": "Nvidia reports record quarter", "url": "u3", "published_utc": "2026-10-27T12:00:00Z"}
d = ni.assign_stories([a, b, c])
assert d[0]["story_id"] == d[1]["story_id"] != d[2]["story_id"]

# clean_tag rejects labels outside the fixed list
assert ni.clean_tag({"asset": "btc", "event_type": "rumour", "tone": "neutral", "confidence": 1}) is None
assert ni.clean_tag({"asset": "$btc", "event_type": "other", "tone": "neutral", "confidence": 3})["asset"] == "BTC"

db_path = "test_news.db"
if os.path.exists(db_path):
    os.remove(db_path)
db = ni.connect(db_path)
ni.store_headlines(db, items)
fake = FakeTagger()
done, todo = ni.tag_new(db, fake)
print(f"tagged {done}/{todo} stories in {len(fake.calls)} calls")
assert done == todo == len(stories)
assert ni.untagged_stories(db) == []

# failure path: a client that raises leaves rows untagged, no crash
db.execute("DELETE FROM tags"); db.commit()
class Broken:
    messages = None
    def __init__(self): self.messages = self
    def create(self, **kw): raise RuntimeError("down")
assert ni.tag_new(db, Broken())[0] == 0
ni.tag_new(db, fake)

idx = ni.daily_index(db)
print("index rows:", len(idx), "first:", idx[:3])
print(ni.top_lines(db, idx[0][0]))

# token size estimate per 1,000 headlines from the real titles, ~4 chars per token
titles = [s[0]["title"] for s in stories.values()]
avg_title = sum(map(len, titles)) / len(titles)
sys_chars = len(ni.SYSTEM)
batch = 25
in_chars_per_batch = sys_chars + batch * (avg_title + 4)
sample_out = json.dumps({"items": [{"id": 12, "asset": "BTC", "event_type": "regulation",
                                    "tone": "negative", "confidence": 0.85}] * batch})
print(f"avg title chars {avg_title:.0f}, system chars {sys_chars}, "
      f"input chars/batch {in_chars_per_batch:.0f}, output chars/batch {len(sample_out)}")
print(f"per 1,000 headlines: ~{1000 / batch * in_chars_per_batch / 4:,.0f} input tokens, "
      f"~{1000 / batch * len(sample_out) / 4:,.0f} output tokens (estimate, 4 chars/token)")

# the check script runs end to end on fake labels (this tests the code, not the tagger)
n = check_tagger.export_sample(db, "test_labels.csv")
rows = list(csv.DictReader(open("test_labels.csv")))
for k, r in enumerate(rows):
    r.update(asset="MARKET", event_type="other" if k % 5 else "regulation",
             tone="neutral" if k % 4 else "negative")
with open("test_labels.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=rows[0].keys()); w.writeheader(); w.writerows(rows)
rep, conf, misses = check_tagger.evaluate(db, "test_labels.csv")
assert rep["n"] == n == 50 and len(misses) == 10
print(rep, dict(conf))
print("all tests passed")
