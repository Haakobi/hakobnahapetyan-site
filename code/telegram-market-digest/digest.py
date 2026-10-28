"""Morning market digest: public Binance futures data -> table -> one LLM summary -> Telegram."""
import html
import os
import re
import sys
import time
from datetime import datetime, timezone

import requests

WATCHLIST = ["BTCUSDT", "ETHUSDT", "SOLUSDT", "BNBUSDT", "XRPUSDT", "DOGEUSDT"]
FAPI = "https://fapi.binance.com"
MODEL = "claude-haiku-5-5"


def get_json(url, params=None, tries=4):
    """GET with retries and exponential backoff. Raises after the last try."""
    for attempt in range(tries):
        try:
            r = requests.get(url, params=params, timeout=10)
            if r.status_code == 429 or r.status_code >= 500:
                raise requests.HTTPError(f"HTTP {r.status_code}")
            r.raise_for_status()
            return r.json()
        except (requests.ConnectionError, requests.Timeout, requests.HTTPError) as e:
            if attempt == tries - 1:
                raise
            wait = 2 ** attempt
            print(f"retry {attempt + 1} after {wait}s: {e}", file=sys.stderr)
            time.sleep(wait)


def fetch_rows():
    tickers = {t["symbol"]: t for t in get_json(f"{FAPI}/fapi/v1/ticker/24hr")}
    premium = {p["symbol"]: p for p in get_json(f"{FAPI}/fapi/v1/premiumIndex")}
    # Most perps settle funding every 8h. fundingInfo lists the ones that differ.
    intervals = {f["symbol"]: f["fundingIntervalHours"]
                 for f in get_json(f"{FAPI}/fapi/v1/fundingInfo")}
    rows = []
    for sym in WATCHLIST:
        t, p = tickers.get(sym), premium.get(sym)
        if not t or not p:
            print(f"missing data for {sym}, skipped", file=sys.stderr)
            continue
        rows.append({
            "symbol": sym.replace("USDT", ""),
            "last": float(t["lastPrice"]),
            "chg_pct": float(t["priceChangePercent"]),
            "vol_musd": float(t["quoteVolume"]) / 1e6,
            "funding_pct": float(p["lastFundingRate"]) * 100,
            "funding_h": intervals.get(sym, 8),
        })
    return rows


def fmt_price(x):
    return f"{x:,.2f}" if x >= 1 else f"{x:.4f}"


def build_table(rows):
    lines = [f"{'coin':<5} {'last':>10} {'24h %':>7} {'vol $M':>8} {'funding %':>10}"]
    for r in rows:
        lines.append(
            f"{r['symbol']:<5} {fmt_price(r['last']):>10} {r['chg_pct']:>+7.2f} "
            f"{r['vol_musd']:>8,.0f} {r['funding_pct']:>+8.4f}/{r['funding_h']}h"
        )
    return "\n".join(lines)


SYSTEM = """You write a short morning note about crypto futures data.
Rules:
- Use only the numbers in the table. Do not add any other number, date or price.
- Describe what the table shows: biggest moves, volume, where funding is positive or negative.
- Funding: positive means longs pay shorts, negative means shorts pay longs. Say no more than that.
- No predictions, no advice, no words like buy, sell, bullish, bearish, should or expect.
- 3 to 5 plain sentences. No headings, no bullet points, no emoji."""


def summarize(table, client):
    """One LLM call. Returns (text, usage) or (None, reason) on any failure."""
    try:
        resp = client.messages.create(
            model=MODEL,
            max_tokens=600,
            thinking={"type": "disabled"},  # a short note needs no reasoning step
            output_config={"effort": "low"},
            system=SYSTEM,
            messages=[{"role": "user", "content": f"Table (Binance USDT perps, last 24h):\n{table}"}],
        )
    except Exception as e:  # network, auth, rate limit, outage: the table still goes out
        return None, f"model call failed: {type(e).__name__}"
    if resp.stop_reason != "end_turn":  # refusal or cut off at max_tokens
        return None, f"stop reason {resp.stop_reason}"
    text = next((b.text for b in resp.content if b.type == "text"), "").strip()
    if not text:
        return None, "empty model reply"
    return text, resp.usage


NUM = re.compile(r"\d[\d,]*\.?\d*")


def numbers_not_in_table(summary, table):
    """Every number in the summary must appear in the table text."""
    known = {n.replace(",", "").rstrip(".") for n in NUM.findall(table)}
    known |= {k.lstrip("0") or "0" for k in known}
    found = [n.replace(",", "").rstrip(".") for n in NUM.findall(summary)]
    return [n for n in found if n not in known and n.lstrip("0") not in known]


def build_message(table, summary):
    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    parts = [f"<b>Morning digest</b> {stamp}"]
    if summary:
        parts.append(html.escape(summary))
    parts.append(f"<pre>{html.escape(table)}</pre>")
    parts.append("Source: Binance USDT perpetuals, public API. Not advice.")
    return "\n\n".join(parts)


def send_telegram(text, token, chat_id, tries=3):
    url = f"https://api.telegram.org/bot{token}/sendMessage"
    payload = {"chat_id": chat_id, "text": text[:4096], "parse_mode": "HTML"}
    for attempt in range(tries):
        try:
            r = requests.post(url, json=payload, timeout=10)
            data = r.json()
            if data.get("ok"):
                return True
            # 4xx means a bad token or chat id: retrying will not help
            if 400 <= r.status_code < 500 and r.status_code != 429:
                print(f"telegram error {r.status_code}: {data.get('description')}", file=sys.stderr)
                return False
        except (requests.ConnectionError, requests.Timeout, ValueError) as e:
            print(f"telegram attempt {attempt + 1} failed: {e}", file=sys.stderr)
        time.sleep(2 ** attempt)
    return False


def make_client():
    import anthropic
    return anthropic.Anthropic()  # reads ANTHROPIC_API_KEY from the environment


def run(client=None, dry_run=False):
    rows = fetch_rows()
    table = build_table(rows)
    summary, info = summarize(table, client or make_client())
    if summary:
        bad = numbers_not_in_table(summary, table)
        if bad:
            print(f"summary dropped, numbers not in table: {bad}", file=sys.stderr)
            summary, info = None, "summary had numbers not in the table"
    if not summary:
        print(f"sending table only ({info})", file=sys.stderr)
    msg = build_message(table, summary)
    if dry_run:
        print(msg)
        return msg
    ok = send_telegram(msg, os.environ["TELEGRAM_BOT_TOKEN"], os.environ["TELEGRAM_CHAT_ID"])
    sys.exit(0 if ok else 1)


if __name__ == "__main__":
    run(dry_run="--dry-run" in sys.argv)
