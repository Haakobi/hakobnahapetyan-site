---
title: A fixed label list is what makes an LLM news tagger checkable
description: Build a daily news index per asset from public RSS feeds, with a cheap LLM tagger, SQLite and a 50-headline check of the labels.
date: 2026-10-28
tags: [News, Investing, LLM, SQLite]
readingTime: 10 min
---

Each morning I want a short count: which assets were in the news yesterday, how many separate stories and whether the wording leaned negative or positive. It is a reading tool, and this post makes no claim that it says anything about prices.

The build: six RSS feeds, a dedupe step, one LLM call per 25 headlines with structured output, SQLite and a daily query. Then a script to check the tagger against your own labels.

![Pipeline in six steps: RSS feeds, dedupe, tagger, SQLite, daily index and Telegram](/blog/llm-news-tagger-index/pipeline.webp)

*The whole pipeline. Only step 3 calls a model.*

## Feeds and the fixed label list

I tested twelve public feeds on 2026-10-28 and kept six that returned items. One fetch of all six gave 150 headlines in about one second.

```python
"""RSS headlines -> dedupe -> LLM tagger with a fixed label list -> SQLite -> daily index per asset."""
import calendar
import hashlib
import json
import re
import sqlite3
import sys
import time
from datetime import datetime, timezone

import feedparser
import requests

FEEDS = {
    "coindesk": "https://www.coindesk.com/arc/outboundfeeds/rss/",
    "cointelegraph": "https://cointelegraph.com/rss",
    "decrypt": "https://decrypt.co/feed",
    "theblock": "https://www.theblock.co/rss.xml",
    "cnbc": "https://www.cnbc.com/id/100003114/device/rss/rss.html",
    "marketwatch": "https://feeds.content.dowjones.io/public/rss/mw_topstories",
}
MODEL = "claude-haiku-5-5"
UA = {"User-Agent": "news-index/0.1 (personal research script)"}

EVENT_TYPES = [
    "earnings", "guidance", "macro_data", "central_bank", "regulation",
    "legal", "hack_or_exploit", "listing_or_delisting", "fund_flows",
    "funding_round", "merger_or_acquisition", "product_launch",
    "price_move", "leadership_change", "opinion", "other",
]
TONES = ["negative", "neutral", "positive"]
```

The model picks `event_type` from these 16 values and `tone` from three, never free text. You cannot count free text: "regulatory action" one day and "SEC enforcement" the next split one kind of event into two rows. And you cannot check it, because agreement with a person only means something when both pick from the same list. With a JSON schema `enum` the API enforces the list. `opinion` and `other` give the model an honest place for headlines that fit nothing else.

![The fixed label lists: 16 event types, 3 tones and the asset field](/blog/llm-news-tagger-index/label-list.webp)

*The labels the model can choose from. The API refuses anything outside these lists.*

## Fetch

```python
def fetch_feed(name, url, tries=3):
    for attempt in range(tries):
        try:
            r = requests.get(url, headers=UA, timeout=15)
            r.raise_for_status()
            return feedparser.parse(r.content).entries
        except requests.RequestException as e:
            print(f"{name}: attempt {attempt + 1} failed: {e}", file=sys.stderr)
            time.sleep(2 ** attempt)
    return []  # one dead feed should not stop the run


def to_utc(entry):
    t = entry.get("published_parsed") or entry.get("updated_parsed")
    ts = calendar.timegm(t) if t else time.time()
    return datetime.fromtimestamp(ts, timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def fetch_all():
    items = []
    for name, url in FEEDS.items():
        for e in fetch_feed(name, url):
            title = re.sub(r"\s+", " ", e.get("title", "")).strip()
            link = e.get("link", "").split("?")[0]
            if title and link:
                items.append({"source": name, "title": title, "url": link,
                              "published_utc": to_utc(e)})
    return items
```

A feed that fails three times returns an empty list, so one dead feed does not stop the run.

## Dedupe across feeds

The same story from different outlets uses different words:

```text
[cointelegraph] Ripple wins final US approval for national trust bank
[decrypt]       Ripple Wins Final OCC Approval for Trust Bank Behind $2.6B RLUSD Stablecoin
```

Jaccard similarity on title words merged nothing at 0.6 on the real feeds: a short and a long title share few words relative to their union. Shared words divided by the shorter title works, with at least four shared words inside 48 hours.

```python
STOP = set("a an the of to in on for and or with by at as is are was be from its it this that new says after over".split())


def title_tokens(title):
    words = re.findall(r"[a-z0-9]+", title.lower().replace("\u2019", "'"))
    # crude stemming: "raises" and "raise" count as the same word
    return {w[:-1] if len(w) > 3 and w.endswith("s") else w
            for w in words if w not in STOP and len(w) > 1}


def overlap(a, b):
    """Shared words divided by the shorter title. Titles differ in length a lot."""
    shared = len(a & b)
    return shared / min(len(a), len(b)) if shared >= 4 else 0.0


def assign_stories(items, threshold=0.6, window_h=48):
    """Same URL = same item. Similar titles within the window = same story."""
    seen_urls, kept, stories = set(), [], []  # stories: (story_id, tokens, ts)
    for it in sorted(items, key=lambda x: x["published_utc"]):
        if it["url"] in seen_urls:
            continue
        seen_urls.add(it["url"])
        it["id"] = hashlib.sha1(it["url"].encode()).hexdigest()[:16]
        toks = title_tokens(it["title"])
        ts = datetime.fromisoformat(it["published_utc"].replace("Z", "+00:00")).timestamp()
        match = next((sid for sid, st, sts in stories
                      if abs(ts - sts) <= window_h * 3600 and overlap(toks, st) >= threshold), None)
        if match is None:
            stories.append((it["id"], toks, ts))
            match = it["id"]
        it["story_id"] = match
        kept.append(it)
    return kept
```

On the 2026-10-28 run this turned 150 headlines into 142 stories. Six stories appeared in more than one feed. I read each group and all six were real matches. It also missed one: two Datavault AI headlines stayed apart because they share too few exact words. A missed merge costs one extra row. A wrong merge hides a story. So the threshold stays strict.

![Seven groups of headlines from different outlets that the dedupe step merged into one story each](/blog/llm-news-tagger-index/dedupe-groups.webp)

*Real dedupe output from a second run on 2026-10-28 at 10:43 UTC, an hour after the run above. The feeds had moved on, so this run found seven groups in 141 stories.*

## The schema

Tags are stored per story, so copies share one tag and the model sees each story once. The `CHECK` constraints refuse a bad value even if one got past the code.

```python
SCHEMA = """
CREATE TABLE IF NOT EXISTS headlines (
    id            TEXT PRIMARY KEY,   -- sha1 of the URL
    story_id      TEXT NOT NULL,      -- id of the first headline of the same story
    source        TEXT NOT NULL,
    title         TEXT NOT NULL,
    url           TEXT NOT NULL,
    published_utc TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS tags (
    story_id   TEXT PRIMARY KEY,      -- one tag per story, copies share it
    asset      TEXT NOT NULL,         -- ticker like BTC or NVDA, else MARKET or NONE
    event_type TEXT NOT NULL,
    tone       TEXT NOT NULL CHECK (tone IN ('negative','neutral','positive')),
    confidence REAL NOT NULL CHECK (confidence BETWEEN 0 AND 1),
    model      TEXT NOT NULL,
    tagged_utc TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_headlines_story ON headlines(story_id);
"""


def connect(path="news.db"):
    db = sqlite3.connect(path)
    db.executescript(SCHEMA)
    return db


def store_headlines(db, items):
    db.executemany(
        "INSERT OR IGNORE INTO headlines VALUES (:id, :story_id, :source, :title, :url, :published_utc)",
        items)
    db.commit()


def untagged_stories(db):
    return db.execute("""
        SELECT h.story_id, h.title FROM headlines h
        LEFT JOIN tags t ON t.story_id = h.story_id
        WHERE t.story_id IS NULL AND h.id = h.story_id""").fetchall()
```

## The tagger

Headlines go out in batches of 25. The code still checks each item: id in range, labels on the list, confidence clamped to 0 to 1. A failed batch stays untagged and the next run retries it.

```python
SYSTEM = f"""You label finance and crypto news headlines for a reading index.
For each headline return:
- asset: the main ticker the headline is about, upper case (BTC, ETH, SOL, NVDA, AAPL).
  Use MARKET for broad market or economy news. Use NONE if no asset or market is the subject.
- event_type: exactly one of {", ".join(EVENT_TYPES)}.
- tone: negative, neutral or positive, for the asset named, judged from the headline words only.
- confidence: 0 to 1, how sure you are of the event_type and tone together.
Label only what the headline says. Do not guess what happens next."""

SCHEMA_OUT = {
    "type": "object",
    "properties": {"items": {"type": "array", "items": {
        "type": "object",
        "properties": {
            "id": {"type": "integer"},
            "asset": {"type": "string"},
            "event_type": {"type": "string", "enum": EVENT_TYPES},
            "tone": {"type": "string", "enum": TONES},
            "confidence": {"type": "number"},
        },
        "required": ["id", "asset", "event_type", "tone", "confidence"],
        "additionalProperties": False,
    }}},
    "required": ["items"],
    "additionalProperties": False,
}


def build_prompt(titles):
    return "\n".join(f"{i}. {t}" for i, t in enumerate(titles))


def clean_tag(raw):
    asset = re.sub(r"[^A-Z0-9.]", "", str(raw["asset"]).upper())[:10] or "NONE"
    if raw["event_type"] not in EVENT_TYPES or raw["tone"] not in TONES:
        return None
    conf = min(max(float(raw["confidence"]), 0.0), 1.0)
    return {"asset": asset, "event_type": raw["event_type"], "tone": raw["tone"], "confidence": conf}


def tag_batch(client, titles):
    resp = client.messages.create(
        model=MODEL,
        max_tokens=4000,
        thinking={"type": "disabled"},
        output_config={"effort": "low", "format": {"type": "json_schema", "schema": SCHEMA_OUT}},
        system=SYSTEM,
        messages=[{"role": "user", "content": build_prompt(titles)}],
    )
    if resp.stop_reason != "end_turn":
        raise RuntimeError(f"stop reason {resp.stop_reason}")
    text = next(b.text for b in resp.content if b.type == "text")
    out = {}
    for raw in json.loads(text)["items"]:
        if 0 <= raw["id"] < len(titles):
            tag = clean_tag(raw)
            if tag:
                out[raw["id"]] = tag
    return out, resp.usage


def tag_new(db, client, batch_size=25):
    todo = untagged_stories(db)
    now = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    done = 0
    for start in range(0, len(todo), batch_size):
        batch = todo[start:start + batch_size]
        try:
            tags, _ = tag_batch(client, [t for _, t in batch])
        except Exception as e:  # leave the batch untagged, the next run picks it up
            print(f"batch at {start} failed: {type(e).__name__}: {e}", file=sys.stderr)
            continue
        rows = [(batch[i][0], g["asset"], g["event_type"], g["tone"], g["confidence"], MODEL, now)
                for i, g in tags.items()]
        db.executemany("INSERT OR REPLACE INTO tags VALUES (?,?,?,?,?,?,?)", rows)
        db.commit()
        done += len(rows)
    return done, len(todo)
```

Tone means the wording of the headline toward the asset. "Ripple wins final US approval for national trust bank" is positive wording for XRP. The label describes the text. It is not a view on XRP.

## The daily index and Telegram

```python
INDEX_SQL = """
SELECT substr(h.published_utc, 1, 10) AS day,
       t.asset,
       COUNT(DISTINCT h.story_id)     AS stories,
       COUNT(*)                       AS items,
       SUM(CASE t.tone WHEN 'positive' THEN 1 WHEN 'negative' THEN -1 ELSE 0 END) AS net_tone
FROM headlines h JOIN tags t ON t.story_id = h.story_id
WHERE t.confidence >= :min_conf AND t.asset NOT IN ('NONE')
GROUP BY day, t.asset
ORDER BY day DESC, stories DESC
"""


def daily_index(db, min_conf=0.6):
    return db.execute(INDEX_SQL, {"min_conf": min_conf}).fetchall()


def top_lines(db, day, n=8):
    rows = [r for r in daily_index(db) if r[0] == day][:n]
    lines = [f"News index {day} (stories, items, net tone)"]
    lines += [f"{asset:<7} {stories:>3} {items:>3} {net:+d}" for _, asset, stories, items, net in rows]
    return "\n".join(lines)


def make_client():
    import anthropic
    return anthropic.Anthropic()  # reads ANTHROPIC_API_KEY


def run(client=None, db_path="news.db"):
    items = assign_stories(fetch_all())
    db = connect(db_path)
    store_headlines(db, items)
    tagged, todo = tag_new(db, client or make_client())
    print(f"headlines {len(items)}, stories {len({i['story_id'] for i in items})}, "
          f"tagged {tagged}/{todo}", file=sys.stderr)
    return db


def send_telegram(text, token, chat_id):
    r = requests.post(f"https://api.telegram.org/bot{token}/sendMessage",
                      json={"chat_id": chat_id, "text": f"<pre>{text}</pre>", "parse_mode": "HTML"},
                      timeout=10)
    return r.ok


if __name__ == "__main__":
    import os
    db = run()
    report = top_lines(db, datetime.now(timezone.utc).strftime("%Y-%m-%d"))
    print(report)
    if "--telegram" in sys.argv:
        send_telegram(report, os.environ["TELEGRAM_BOT_TOKEN"], os.environ["TELEGRAM_CHAT_ID"])
```

Per day and asset you get separate stories, items (copies included) and net tone, which is positive minus negative. Tags under 0.6 confidence and `NONE` are left out. `--telegram` posts the top lines with the same `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` as my market digest bot.

## Checking the tagger

1. `python check_tagger.py export` writes 50 tagged headlines to `labels.csv` with empty label columns.
2. Fill in asset, event type and tone yourself, without looking at the model tags.
3. `python check_tagger.py` prints agreement per field, a tone confusion table and each event type disagreement.

```python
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
```

The confusion table shows where the misses went. If the model often says neutral where you said negative, it shows up in one cell. Add an example line to the prompt and check again on 50 fresh headlines. The disagreement list sometimes points at the label list instead: if many misses sit between `regulation` and `legal`, you may only need one of them.

I have not run the tagger on a real key for this post, so I show no agreement numbers. The check script ran end to end with a fake tagger and made-up labels. That tests the code only.

## Cost per 1,000 headlines

From the real titles: 77 characters on average, plus a 758 character system prompt. A batch of 25 is about 2,800 characters in and about 2,400 characters of JSON out. At roughly 4 characters per token, 1,000 headlines need about 28,000 input and 24,000 output tokens. At Claude Haiku 5.5 prices ($0.10 and $0.50 per million) that is about $0.015. This estimate leaves out the tokens the API adds for the schema, so log `resp.usage` on a real run.

## Run it yourself

```bash
mkdir news-index && cd news-index
python3 -m venv venv
./venv/bin/pip install anthropic requests feedparser
# save news_index.py and check_tagger.py from this post
export ANTHROPIC_API_KEY="..."
./venv/bin/python news_index.py              # fetch, tag, print today's index
./venv/bin/python check_tagger.py export     # 50 headlines to label by hand
```

Run it from cron a few times a day so headlines do not drop out of a feed before you fetch them.

If you want a news index like this built for your team, on your own sources and labels, write to me.
