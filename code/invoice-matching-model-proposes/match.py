import csv, re, unicodedata
from datetime import date, timedelta
from decimal import Decimal
from difflib import SequenceMatcher
from itertools import combinations

FEE_MAX = Decimal("30.00")    # bank charges we write off without a person
FX_TOL = Decimal("0.01")      # 1% band, only for invoices raised in another currency
NAME_MIN = 0.90               # fuzzy name threshold: tight on purpose
LATE_DAYS = 45                # a payment may land this long after the due date
MAX_CANDIDATES, MAX_GROUP = 12, 4   # limits for the subset search

def load():
    inv = {}
    for r in csv.DictReader(open("invoices.csv")):
        r["open"] = Decimal(r["amount_gbp"])
        r["issue_date"], r["due_date"] = date.fromisoformat(r["issue_date"]), date.fromisoformat(r["due_date"])
        inv[r["invoice_id"]] = r
    bank = []
    for r in csv.DictReader(open("bank.csv")):
        r["amount"], r["date"] = Decimal(r["amount"]), date.fromisoformat(r["date"])
        bank.append(r)
    return inv, sorted(bank, key=lambda b: b["date"])

def norm_name(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().upper()
    s = s.replace(".", "").replace("&", " AND ")
    s = re.sub(r"[^A-Z ]", " ", s)
    s = re.sub(r"\b(LTD|LIMITED|PLC|LLP|GMBH|BV|SA|STE|SOCIETE|INC|PAYMENTS?)\b", " ", s)
    return " ".join(s.split())

def name_score(a, b):
    return SequenceMatcher(None, norm_name(a), norm_name(b)).ratio()

def amount_fit(paid, due, foreign):
    diff = due - paid
    if abs(diff) <= Decimal("0.01"):
        return "exact"
    if Decimal(0) < diff <= FEE_MAX:
        return "fee"
    if foreign and abs(diff) <= due * FX_TOL:
        return "fx"
    return None

def refs_in(text, inv):
    ids = {f"INV-{d}" for d in re.findall(r"(?<!\d)(\d{5})(?!\d)", text)}
    return [i for i in sorted(ids) if i in inv and inv[i]["open"] > 0]

def fit_group(b, group):
    total = sum(g["open"] for g in group)
    return amount_fit(b["amount"], total, all(g["currency"] != "GBP" for g in group))

def open_for(inv, b, customer=None):
    return [i for i in inv.values() if i["open"] > 0 and i["issue_date"] <= b["date"]
            <= i["due_date"] + timedelta(days=LATE_DAYS) and (customer is None or i["customer"] == customer)]

def best_customer(b, inv):
    names = {i["customer"] for i in inv.values()}
    score, name = max((name_score(b["counterparty"], n), n) for n in names)
    return name if score >= NAME_MIN else None

# ---- the stages: each returns (invoice_ids, fit) or None ----
def s1_reference(b, inv):
    ids = refs_in(b["reference"], inv)
    fit = ids and fit_group(b, [inv[i] for i in ids])
    return (ids, fit) if fit else None

def s2_amount_date(b, inv):
    # exact amount only: with no name or reference, a fee band lets the wrong invoice in
    hits = [i for i in open_for(inv, b) if amount_fit(b["amount"], i["open"], False) == "exact"]
    return ([hits[0]["invoice_id"]], "exact") if len(hits) == 1 else None

def s3_name(b, inv):
    cust = best_customer(b, inv)
    if not cust:
        return None
    hits = [i for i in open_for(inv, b, cust) if fit_group(b, [i])]
    return ([hits[0]["invoice_id"]], fit_group(b, hits)) if len(hits) == 1 else None

def s4_partial_or_group(b, inv):
    cust = best_customer(b, inv)
    if not cust:
        return None
    ids = refs_in(b["reference"], inv)
    if len(ids) == 1 and inv[ids[0]]["customer"] == cust:
        i = inv[ids[0]]
        if fit_group(b, [i]):
            return ids, fit_group(b, [i])          # the last part of a split payment
        if b["amount"] < i["open"]:
            return ids, "partial"
    pool = sorted(open_for(inv, b, cust), key=lambda i: i["issue_date"])[:MAX_CANDIDATES]
    found = [c for k in range(1, MAX_GROUP + 1) for c in combinations(pool, k) if fit_group(b, c)]
    if len(found) == 1:                            # two subsets fit (a single counts): a person decides
        return [g["invoice_id"] for g in found[0]], fit_group(b, found[0])
    return None

def apply(b, ids, fit, inv):
    if fit == "partial":
        inv[ids[0]]["open"] -= b["amount"]
    else:
        for i in ids:
            inv[i]["open"] = Decimal(0)

def run_rules(inv, bank):
    matched, left = [], bank
    for name, stage in [("1 reference", s1_reference), ("2 amount+date", s2_amount_date),
                        ("3 fuzzy name", s3_name), ("4 partial/group", s4_partial_or_group)]:
        still = []
        for b in left:
            m = stage(b, inv)
            if m:
                apply(b, *m, inv)
                matched.append({"bank_id": b["bank_id"], "invoice_ids": m[0], "fit": m[1], "stage": name})
            else:
                still.append(b)
        print(f"stage {name:16} cleared {len(left) - len(still):3}   left {len(still)}")
        left = still
    return matched, left
