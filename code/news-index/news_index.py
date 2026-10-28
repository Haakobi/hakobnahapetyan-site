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


# ---------- fetch ----------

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


# ---------- dedupe ----------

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


# ---------- storage ----------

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


# ---------- tagger ----------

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


# ---------- daily index ----------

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
