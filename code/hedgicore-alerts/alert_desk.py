"""Hedgicore alerts into Telegram, with a journal line for each one.

    export HEDGICORE_API_KEY=hck_live_...        # read:market and read:alerts only
    export HEDGICORE_WEBHOOK_SECRET=whsec_...
    export TELEGRAM_BOT_TOKEN=... TELEGRAM_CHAT_ID=...
    export ANTHROPIC_API_KEY=...                 # optional: without it, no journal line
    python alert_desk.py watchlist               # morning lines for your pairs
    python alert_desk.py serve                   # webhook receiver on 127.0.0.1:8787
"""

import hashlib
import hmac
import json
import os
import queue
import sqlite3
import sys
import threading
import time
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, HTTPServer

import requests

API = os.environ.get("HEDGICORE_API_URL", "https://api.hedgicore.com")
MODEL = "claude-haiku-5-5"
WATCHLIST = [("ETHUSDT", "BTCUSDT"), ("SOLUSDT", "AVAXUSDT"), ("LINKUSDT", "DOTUSDT")]


# ---------- reading the API ----------

def hc_get(path, params=None, tries=4):
    headers = {"Authorization": f"Bearer {os.environ['HEDGICORE_API_KEY']}"}
    for attempt in range(tries):
        r = requests.get(f"{API}{path}", params=params, headers=headers, timeout=15)
        if r.status_code in (429, 503):
            time.sleep(int(r.headers.get("Retry-After", 2 ** attempt)))
            continue
        r.raise_for_status()
        return r.json()
    raise RuntimeError(f"{path}: still limited after {tries} tries")


def watchlist_lines(pairs=WATCHLIST, tf="1h"):
    lines = []
    for a, b in pairs:
        s = hc_get(f"/api/v1/pairs/{a}/{b}/summary", {"tf": tf})
        flag = "" if s["dataQuality"] == "ok" and not s["stale"] else "  (check data)"
        lines.append(f"{s['pair']:<20} z {s['zLast']:+.2f}  score {s['score']:>3}{flag}")
    return lines


# ---------- receiving alerts ----------

def verify(secret, headers, body, now=None):
    ts = headers.get("X-Hedgicore-Timestamp", "")
    seq = headers.get("X-Hedgicore-Seq", "")
    got = headers.get("X-Hedgicore-Signature", "")
    if not ts.isdigit() or abs((now or time.time()) - int(ts)) > 300:
        return False
    mac = hmac.new(secret.encode(), f"{ts}.{seq}.".encode() + body, hashlib.sha256)
    return hmac.compare_digest("sha256=" + mac.hexdigest(), got)


def connect(path="desk.db"):
    db = sqlite3.connect(path, check_same_thread=False)
    db.execute("""CREATE TABLE IF NOT EXISTS alerts (
        id TEXT PRIMARY KEY, received_utc TEXT NOT NULL, body TEXT NOT NULL,
        journal TEXT)""")
    return db


def first_time(db, event_id, body):
    """True the first time we see this id. Hedgicore can deliver an alert twice."""
    try:
        with db:
            db.execute("INSERT INTO alerts (id, received_utc, body) VALUES (?, ?, ?)",
                       (event_id, datetime.now(timezone.utc).isoformat(), body.decode()))
        return True
    except sqlite3.IntegrityError:
        return False


def make_handler(secret, db, jobs):
    class Handler(BaseHTTPRequestHandler):
        def do_POST(self):
            body = self.rfile.read(int(self.headers.get("Content-Length", "0")))
            if not verify(secret, self.headers, body):
                self.send_response(401)
                self.end_headers()
                return
            self.send_response(204)  # answer inside 5 seconds, work after
            self.end_headers()
            event_id = self.headers["X-Hedgicore-Event-Id"]
            if first_time(db, event_id, body):
                jobs.put(json.loads(body))

        def log_message(self, *args):
            pass
    return Handler


# ---------- what happens to one alert ----------

def alert_text(a):
    when = datetime.fromtimestamp(a["barCloseTs"] / 1000, timezone.utc).strftime("%H:%M UTC")
    head = f"{a['pair']} {a['tf']} {a['kind'].replace('_', ' ')} at the {when} close"
    lines = [head, a["reason"]]
    if a.get("buy") or a.get("sell"):
        lines.append(f"buy {', '.join(a.get('buy') or []) or '-'}  sell {', '.join(a.get('sell') or []) or '-'}")
    if a.get("pnlPctGross") is not None:
        lines.append(f"modelled gross result {a['pnlPctGross']:+.2f}%")
    if a.get("late"):
        lines.append("late: decided more than one bar after the close")
    return "\n".join(lines)


def recent_headlines(a, news_db="news.db", hours=6):
    """Headlines tagged with either coin in the hours before the bar closed, none after it."""
    if not os.path.exists(news_db) or not a.get("pair"):
        return []
    coins = [c.removesuffix("USDT") for c in a["pair"].split("|")]
    close = datetime.fromtimestamp(a["barCloseTs"] / 1000, timezone.utc)
    since = datetime.fromtimestamp(a["barCloseTs"] / 1000 - hours * 3600, timezone.utc)
    q = f"""SELECT h.published_utc, h.title FROM headlines h JOIN tags t ON t.story_id = h.story_id
            WHERE t.asset IN ({','.join('?' * len(coins))}) AND h.published_utc >= ? AND h.published_utc <= ?
            GROUP BY h.story_id ORDER BY h.published_utc DESC LIMIT 5"""
    with sqlite3.connect(news_db) as n:
        return [f"{t[11:16]} {title}" for t, title in n.execute(q, (*coins, since.isoformat(), close.isoformat()))]


JOURNAL_PROMPT = """You keep a trading journal for a person who uses alerts from their own rule.
Write two or three plain sentences for the entry below.
Use only the facts given. Do not predict prices. Do not give advice.
If there are no headlines, say that no news was found for these coins in the last hours."""


def journal_line(client, alert, headlines):
    facts = alert_text(alert) + "\n\nHeadlines:\n" + ("\n".join(headlines) or "none")
    try:
        resp = client.messages.create(
            model=MODEL, max_tokens=300, system=JOURNAL_PROMPT,
            messages=[{"role": "user", "content": facts}])
        return "".join(b.text for b in resp.content if b.type == "text").strip() or None
    except Exception as e:
        print(f"journal skipped: {e}", file=sys.stderr)
        return None


def send_telegram(text, token, chat_id):
    r = requests.post(f"https://api.telegram.org/bot{token}/sendMessage",
                      json={"chat_id": chat_id, "text": text}, timeout=15)
    return r.ok


def handle(event, db, client, send):
    if event["type"] != "alert":
        send(f"Hedgicore test delivery {event['id']}: signature checked")
        return
    a = event["data"]
    journal = journal_line(client, a, recent_headlines(a)) if client else None
    with db:
        db.execute("UPDATE alerts SET journal = ? WHERE id = ?", (journal, event["id"]))
    send(alert_text(a) + (f"\n\n{journal}" if journal else ""))


def worker(jobs, db, client, send):
    while True:
        event = jobs.get()
        try:
            handle(event, db, client, send)
        except Exception as e:
            print(f"alert {event.get('id')} failed: {e}", file=sys.stderr)


def serve(port=8787):
    db, jobs = connect(), queue.Queue()
    client = None
    if os.environ.get("ANTHROPIC_API_KEY"):
        import anthropic
        client = anthropic.Anthropic()
    token, chat = os.environ["TELEGRAM_BOT_TOKEN"], os.environ["TELEGRAM_CHAT_ID"]
    send = lambda text: send_telegram(text, token, chat)
    threading.Thread(target=worker, args=(jobs, db, client, send), daemon=True).start()
    handler = make_handler(os.environ["HEDGICORE_WEBHOOK_SECRET"], db, jobs)
    print(f"listening on 127.0.0.1:{port}")
    HTTPServer(("127.0.0.1", port), handler).serve_forever()


if __name__ == "__main__":
    if sys.argv[1:] == ["watchlist"]:
        print("\n".join(watchlist_lines()))
    elif sys.argv[1:] == ["serve"]:
        serve()
    else:
        print(__doc__)
