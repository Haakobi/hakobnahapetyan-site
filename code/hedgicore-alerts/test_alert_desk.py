"""Tests against the published samples and a local fake API. No real keys."""
import hashlib, hmac, json, os, queue, sqlite3, subprocess, sys, tempfile, threading, time
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from types import SimpleNamespace

import requests

DOCS = Path.home() / "hedgicore-v2/hedgicore-api-docs/samples"
os.chdir(tempfile.mkdtemp())
os.environ["HEDGICORE_API_KEY"] = "hck_live_" + "x" * 40
sys.path.insert(0, str(Path(__file__).parent))
import alert_desk as d

ok = 0
def check(cond, msg):
    global ok
    assert cond, msg
    ok += 1
    print("PASS", msg)

# 1. watchlist against a fake API that returns the published summary sample, with one 429 first
summary = json.loads((DOCS / "marketGetPairSummary.json").read_text())
seen_auth, calls = [], {"n": 0}
class FakeApi(BaseHTTPRequestHandler):
    def do_GET(self):
        calls["n"] += 1
        seen_auth.append(self.headers.get("Authorization"))
        if calls["n"] == 1:
            self.send_response(429); self.send_header("Retry-After", "1"); self.end_headers(); return
        self.send_response(200); self.send_header("Content-Type", "application/json"); self.end_headers()
        self.wfile.write(json.dumps(summary).encode())
    def log_message(self, *a): pass
api = HTTPServer(("127.0.0.1", 0), FakeApi)
threading.Thread(target=api.serve_forever, daemon=True).start()
d.API = f"http://127.0.0.1:{api.server_port}"
lines = d.watchlist_lines([("ETHUSDT", "BTCUSDT")])
print("   ", lines[0])
check(lines[0].startswith("BTCUSDT|ETHUSDT") and "z -1.04" in lines[0], "watchlist line from the summary sample")
check(seen_auth[-1] == "Bearer " + os.environ["HEDGICORE_API_KEY"] and calls["n"] == 2, "bearer key sent, 429 retried")

# 2. signature: Python matches the docs' openssl recipe
secret, body = "whsec_test", json.dumps({"type": "test", "id": "alr_t"}).encode()
ts, seq = str(int(time.time())), "0"
sig = "sha256=" + hmac.new(secret.encode(), f"{ts}.{seq}.".encode() + body, hashlib.sha256).hexdigest()
Path("body.json").write_bytes(body)
out = subprocess.run(["bash", "-c", f"{{ printf '%s.%s.' {ts} {seq}; cat body.json; }} | openssl dgst -sha256 -hmac {secret} -r | cut -d' ' -f1"],
                     capture_output=True, text=True).stdout.strip()
check(sig == "sha256=" + out, "signature equals the openssl recipe in the docs")
h = {"X-Hedgicore-Timestamp": ts, "X-Hedgicore-Seq": seq, "X-Hedgicore-Signature": sig}
check(d.verify(secret, h, body), "good signature accepted")
check(not d.verify(secret, h, body + b" "), "changed body refused")
check(not d.verify(secret, h, body, now=time.time() + 301), "delivery older than 5 minutes refused")

# 3. receiver end to end: 204, repeat skipped, bad signature 401
db, jobs = d.connect("desk.db"), queue.Queue()
srv = HTTPServer(("127.0.0.1", 0), d.make_handler(secret, db, jobs))
threading.Thread(target=srv.serve_forever, daemon=True).start()
alert = {"id": "alr_1", "seq": 7, "subscriptionId": "sub_1", "barCloseTs": 1793178000000, "kind": "enter_short",
         "reason": "z crossed above the entry band", "late": False, "emittedAt": "2026-10-28T09:00:05Z",
         "pair": "BTCUSDT|ETHUSDT", "tf": "1h", "buy": ["BTCUSDT"], "sell": ["ETHUSDT"], "z": 2.1}
ab = json.dumps({"type": "alert", "id": "alr_1", "data": alert, "risk": "Trading involves risk. Not financial advice."}).encode()
ts = str(int(time.time()))
hdr = {"X-Hedgicore-Timestamp": ts, "X-Hedgicore-Seq": "7", "X-Hedgicore-Event-Id": "alr_1",
       "X-Hedgicore-Signature": "sha256=" + hmac.new(secret.encode(), f"{ts}.7.".encode() + ab, hashlib.sha256).hexdigest()}
url = f"http://127.0.0.1:{srv.server_port}/"
r1, r2 = requests.post(url, data=ab, headers=hdr), requests.post(url, data=ab, headers=hdr)
r3 = requests.post(url, data=ab, headers={**hdr, "X-Hedgicore-Signature": "sha256=00"})
check((r1.status_code, r2.status_code, r3.status_code) == (204, 204, 401), "204, 204 on repeat, 401 on bad signature")
check(jobs.qsize() == 1, "repeat delivery queued once")

# 4. handling: journal from headlines in the news index, Telegram text, journal stored
with sqlite3.connect("news.db") as n:
    n.executescript("""CREATE TABLE headlines (id TEXT PRIMARY KEY, story_id TEXT, source TEXT, title TEXT, url TEXT, published_utc TEXT);
                       CREATE TABLE tags (story_id TEXT PRIMARY KEY, asset TEXT, event_type TEXT, tone TEXT, confidence REAL, model TEXT, tagged_utc TEXT);""")
    n.execute("INSERT INTO headlines VALUES ('h1','s1','x','Example headline about ETH','u','2026-10-28T07:10:00+00:00')")
    n.execute("INSERT INTO tags VALUES ('s1','ETH','other','neutral',0.9,'m','t')")
    n.execute("INSERT INTO headlines VALUES ('h2','s2','x','Published after the close','u','2026-10-28T09:30:00+00:00')")
    n.execute("INSERT INTO tags VALUES ('s2','BTC','other','neutral',0.9,'m','t')")
heads = d.recent_headlines(alert)
check(heads == ["07:10 Example headline about ETH"], "headline before the close found, headline after the close left out")
class FakeClient:
    def __init__(self): self.messages = self; self.seen = None
    def create(self, **kw):
        self.seen = kw
        return SimpleNamespace(content=[SimpleNamespace(type="text", text="Example journal line.")])
sent, fc = [], FakeClient()
d.handle(jobs.get(), db, fc, sent.append)
print("   ", sent[0].replace("\n", " / "))
check("Example headline about ETH" in fc.seen["messages"][0]["content"], "model sees the alert and the headline")
check(sent[0].startswith("BTCUSDT|ETHUSDT 1h enter short at the 09:00 UTC close") and sent[0].endswith("Example journal line."), "Telegram text built")
check(db.execute("SELECT journal FROM alerts WHERE id='alr_1'").fetchone()[0] == "Example journal line.", "journal stored")
class Broken:
    messages = SimpleNamespace(create=lambda **kw: (_ for _ in ()).throw(RuntimeError("down")))
sent.clear(); d.handle({"type": "alert", "id": "alr_1", "data": alert}, db, Broken(), sent.append)
check(sent and "Example journal line" not in sent[0], "model down: the alert still goes out")
print(f"{ok} checks passed")
