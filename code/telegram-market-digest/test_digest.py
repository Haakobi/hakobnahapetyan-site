"""Tests on real Binance data with a fake LLM client (no API key needed)."""
import time
from types import SimpleNamespace

import digest


class FakeClient:
    """Mimics client.messages.create and returns a canned reply."""
    def __init__(self, text=None, error=None, reply_fn=None):
        self.text, self.error, self.reply_fn, self.calls = text, error, reply_fn, []
        self.messages = self

    def create(self, **kwargs):
        self.calls.append(kwargs)
        if self.error:
            raise self.error
        text = self.reply_fn(kwargs) if self.reply_fn else self.text
        return SimpleNamespace(
            stop_reason="end_turn",
            content=[SimpleNamespace(type="text", text=text)],
            usage=SimpleNamespace(input_tokens=0, output_tokens=0),
        )


t0 = time.time()
rows = digest.fetch_rows()
fetch_s = time.time() - t0
table = digest.build_table(rows)
print(f"rows fetched: {len(rows)} in {fetch_s:.2f}s\n{table}\n")
assert len(rows) == len(digest.WATCHLIST)

# 1. a good summary that only quotes table numbers passes the guard
top = max(rows, key=lambda r: abs(r["chg_pct"]))
good = f"{top['symbol']} moved the most at {top['chg_pct']:+.2f}% over 24h."
assert digest.numbers_not_in_table(good, table) == [], digest.numbers_not_in_table(good, table)

# 2. a summary with an invented number is caught
bad = "BTC could reach 250,000 soon."
assert digest.numbers_not_in_table(bad, table) == ["250000"]

# 3. full run: the fake model quotes the first data row of the table it was given
def quote_first_row(kwargs):
    first = kwargs["messages"][0]["content"].splitlines()[2].split()
    return f"{first[0]} changed {first[2]}% over 24h."
msg = digest.run(client=FakeClient(reply_fn=quote_first_row), dry_run=True)
assert "changed" in msg and "<pre>" in msg

# 4. model call fails: table still sent
msg = digest.run(client=FakeClient(error=RuntimeError("down")), dry_run=True)
assert "<pre>" in msg

# 5. model invents a number: summary dropped, table still sent
msg = digest.run(client=FakeClient(text=bad), dry_run=True)
assert "250,000" not in msg and "<pre>" in msg

# 6. Telegram with a fake token returns False without crashing (real API call)
assert digest.send_telegram("test", "123:fake", "1", tries=1) is False

# size of the one LLM call, estimated at ~4 characters per token
prompt_chars = len(digest.SYSTEM) + len(table) + 60
print(f"prompt chars: {prompt_chars}, est input tokens: {prompt_chars // 4}")
print("all tests passed")
