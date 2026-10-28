import csv, json, re, statistics, sys
from collections import Counter, defaultdict
from datetime import datetime
from decimal import Decimal

CATEGORIES = ["Groceries", "Eating out", "Transport", "Housing", "Utilities",
              "Subscriptions", "Shopping", "Health and fitness", "Travel",
              "Pets", "Personal care", "Income", "Transfers", "Other"]
MODEL = "claude-haiku-5-5"
THRESHOLD = 0.80

# ---------- 1. normalise ----------
BANK_PREFIX = r"^(CARD PAYMENT TO|DIRECT DEBIT|STANDING ORDER TO|BACS CREDIT|FASTER PAYMENT FROM)\s+"
READER_PREFIX = r"^(SQ|SUMUP|ZETTLE_?|PAYPAL) ?\*"   # card readers: real name comes after the *

def clean_merchant(desc):
    s = desc.upper().strip()
    s = re.sub(BANK_PREFIX, "", s)
    s = re.sub(READER_PREFIX, "", s)
    s = re.sub(r"\*.*$", "", s)                    # AMZN MKTP UK*X1Y2Z3 -> AMZN MKTP UK
    s = re.sub(r"\b[A-Z0-9]*\d[A-Z0-9]*\b", " ", s)  # any token with a digit: store ids, refs, accounts
    s = re.sub(r"[^A-Z& ]", " ", s)
    return re.sub(r"\s+", " ", s).strip()

def load(path):
    txs = []
    with open(path, newline="") as f:
        for r in csv.DictReader(f):
            txs.append({
                "date": datetime.strptime(r["Date"], "%d/%m/%Y").date(),
                "raw": r["Description"],
                "merchant": clean_merchant(r["Description"]),
                "amount": Decimal(r["Amount"].replace(",", "")),  # negative = money out
            })
    return sorted(txs, key=lambda t: t["date"])

# ---------- 2. rules ----------
def apply_rules(tx, rules):
    if tx["merchant"] in rules["merchants"]:
        return rules["merchants"][tx["merchant"]], "merchant_map"
    for pattern, category in rules["patterns"]:
        if re.search(pattern, tx["merchant"]):
            return category, "regex"
    return None, None

# ---------- 3. the model, only for what rules missed ----------
TOOL = {
    "name": "classify",
    "description": "Assign each merchant to exactly one category.",
    "input_schema": {
        "type": "object",
        "properties": {"results": {"type": "array", "items": {
            "type": "object",
            "properties": {
                "id": {"type": "integer"},
                "category": {"type": "string", "enum": CATEGORIES},
                "confidence": {"type": "number", "minimum": 0, "maximum": 1},
            },
            "required": ["id", "category", "confidence"]}}},
        "required": ["results"],
    },
}
PROMPT = ("Classify these card and bank merchants from a UK personal account. "
          "Use only the given categories. If you cannot tell, use Other with low confidence.\n\n")

def classify_with_llm(client, merchants, batch=50):
    """merchants: list of dicts with merchant, direction, typical, count. Returns {merchant: (category, confidence)}."""
    out = {}
    for start in range(0, len(merchants), batch):
        chunk = merchants[start:start + batch]
        lines = [f'{i}. "{m["merchant"]}" {m["direction"]}, typical {m["typical"]}, seen {m["count"]} times'
                 for i, m in enumerate(chunk)]
        resp = client.messages.create(
            model=MODEL, max_tokens=4000, tools=[TOOL],
            tool_choice={"type": "tool", "name": "classify"},
            messages=[{"role": "user", "content": PROMPT + "\n".join(lines)}])
        block = next(b for b in resp.content if b.type == "tool_use")
        for r in block.input["results"]:
            ok = r["category"] in CATEGORIES and 0 <= r["id"] < len(chunk)
            if ok:  # never trust the schema alone
                out[chunk[r["id"]]["merchant"]] = (r["category"], float(r["confidence"]))
    return out

def categorise(txs, rules, client):
    misses = []
    for t in txs:
        t["category"], t["source"] = apply_rules(t, rules)
        if t["category"] is None:
            misses.append(t)
    groups = defaultdict(list)                      # send each merchant once, not each row
    for t in misses:
        groups[t["merchant"]].append(t)
    merchants = [{"merchant": m, "count": len(ts),
                  "direction": "money out" if ts[0]["amount"] < 0 else "money in",
                  "typical": f'{statistics.median(abs(t["amount"]) for t in ts):.2f}'}
                 for m, ts in groups.items()]
    answers = classify_with_llm(client, merchants) if merchants else {}
    review = []
    for m in merchants:
        category, conf = answers.get(m["merchant"], ("Other", 0.0))
        accepted = conf >= THRESHOLD and m["direction"] == "money out"   # money in: a person decides
        for t in groups[m["merchant"]]:
            t["category"], t["source"] = (category, "llm") if accepted else ("Other", "review")
        if not accepted:
            review.append({**m, "model_guess": category, "confidence": conf, "correct_category": ""})
    return merchants, review

# ---------- 4. corrections become rules ----------
def learn(review_path, rules_path):
    rules = json.load(open(rules_path))
    added = 0
    for r in csv.DictReader(open(review_path)):
        if r["correct_category"] in CATEGORIES:
            rules["merchants"][r["merchant"]] = r["correct_category"]
            added += 1
    json.dump(rules, open(rules_path, "w"), indent=2)
    return added

# ---------- 5. monthly summary and recurring payments ----------
def monthly_spend(txs):
    table = defaultdict(Decimal)
    for t in txs:
        if t["amount"] < 0 and t["category"] not in ("Transfers",):
            table[(t["date"].strftime("%Y-%m"), t["category"])] += -t["amount"]
    return table

def recurring(txs, min_count=3):
    by_key = defaultdict(list)                      # same merchant AND same amount
    for t in txs:
        if t["amount"] < 0:
            by_key[(t["merchant"], t["amount"])].append(t["date"])
    found = []
    for (merchant, amount), dates in by_key.items():
        if len(dates) < min_count:
            continue
        gaps = [(b - a).days for a, b in zip(dates, dates[1:])]
        med = statistics.median(gaps)
        for label, lo, hi in (("weekly", 6, 8), ("monthly", 27, 33), ("yearly", 360, 370)):
            if lo <= med <= hi and max(gaps) - min(gaps) <= 6:
                found.append((merchant, -amount, label, len(dates)))
    return sorted(found, key=lambda r: -r[1])

def main():
    mode = sys.argv[1]
    if mode == "learn":
        print("rules added:", learn("review.csv", "rules.json"))
        return
    if "--fake" in sys.argv:
        from fake_client import FakeClient
        client = FakeClient()
    else:
        import anthropic
        client = anthropic.Anthropic()              # reads ANTHROPIC_API_KEY
    txs = load("bank_export.csv")
    rules = json.load(open("rules.json"))
    merchants, review = categorise(txs, rules, client)
    src = Counter(t["source"] for t in txs)
    n = len(txs)
    print(f"rows: {n}")
    for s in ("merchant_map", "regex", "llm", "review"):
        print(f"  {s:13} {src[s]:4}  {src[s] / n:6.1%}")
    print(f"unique merchants sent to model: {len(merchants)}, to review: {len(review)}")
    with open("review.csv", "w", newline="") as f:
        cols = ["merchant", "count", "direction", "typical", "model_guess", "confidence", "correct_category"]
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        w.writerows(review)
    spend = monthly_spend(txs)
    totals = defaultdict(Decimal)
    for (_, cat), v in spend.items():
        totals[cat] += v
    print("\nspend by category, 2025 (monthly average)")
    for cat, v in sorted(totals.items(), key=lambda kv: -kv[1]):
        print(f"  {cat:20} {v:10.2f}  {v / 12:8.2f}")
    print("\nrecurring payments (same amount, regular interval)")
    for merchant, amount, label, count in recurring(txs):
        print(f"  {merchant:28} {amount:8.2f}  {label:8} x{count}")

if __name__ == "__main__":
    main()
