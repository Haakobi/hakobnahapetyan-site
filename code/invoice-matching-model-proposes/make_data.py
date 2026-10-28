# make_data.py: SYNTHETIC receivables and bank lines with known answers (truth.json). No real data.
import csv, json, random
from datetime import date, timedelta

random.seed(11)
CUSTOMERS = [  # (ledger name, how the bank shows it, invoice currency)
    ("Acme Industrial Ltd", "ACME INDUSTRIAL LIMITED", "GBP"), ("Brightwater Foods Ltd", "BRIGHTWATER FOODS", "GBP"),
    ("Calder & Rowe LLP", "CALDER AND ROWE LLP", "GBP"), ("Dunmore Logistics Ltd", "DUNMORE LOGISTICS LTD", "GBP"),
    ("Eastgate Clinics Ltd", "EASTGATE CLINICS", "GBP"), ("Fenwick Marine Ltd", "FENWICK MARINE LTD", "GBP"),
    ("Greyfield Hotels plc", "GREYFIELD HOTELS PLC", "GBP"), ("Holt Engineering Ltd", "HOLT ENGINEERING", "GBP"),
    ("Ivory Lane Studio", "IVORY LANE STUDIO", "GBP"), ("Juniper Health Ltd", "JUNIPER HEALTH LTD", "GBP"),
    ("Kestrel Software Ltd", "KESTREL SOFTWARE LTD", "GBP"), ("Larkspur Retail Ltd", "LARKSPUR RETAIL", "GBP"),
    ("Müller Werkzeug GmbH", "MULLER WERKZEUG GMBH", "EUR"), ("Van Dijk Trading BV", "VAN DIJK TRADING B.V.", "EUR"),
    ("Société Belair SA", "STE BELAIR SA", "EUR"), ("Northwind Trading Ltd", "NORTHWIND GRP HOLDINGS", "GBP"),
]
invoices, bank, truth = [], [], {}
n = 10000
start = date(2026, 6, 1)
for i in range(190):
    n += 1
    cust, bank_name, ccy = random.choice(CUSTOMERS)
    issued = start + timedelta(days=random.randint(0, 75))
    amt = round(random.uniform(300, 9000), 2)
    invoices.append({"invoice_id": f"INV-{n}", "customer": cust, "currency": ccy, "amount_gbp": f"{amt:.2f}",
                     "issue_date": issued.isoformat(), "due_date": (issued + timedelta(days=30)).isoformat()})
inv_by_cust = {}
for inv in invoices:
    inv_by_cust.setdefault(inv["customer"], []).append(inv)

def line(paid_on, amount, ref, name, ids):
    bid = f"B{len(bank) + 1:04d}"
    bank.append({"bank_id": bid, "date": paid_on.isoformat(), "amount": f"{amount:.2f}",
                 "counterparty": name, "reference": ref})
    truth[bid] = ids

used = set()
pool = invoices[:]
random.shuffle(pool)
for inv in pool:
    if inv["invoice_id"] in used:
        continue
    cust = next(c for c in CUSTOMERS if c[0] == inv["customer"])
    bname, ccy = cust[1], cust[2]
    amt = float(inv["amount_gbp"])
    paid = date.fromisoformat(inv["issue_date"]) + timedelta(days=random.randint(10, 45))
    acct = f"{random.randint(10**7, 10**8 - 1)}"
    r = random.random()
    iid = inv["invoice_id"]
    if ccy == "EUR":  # paid in EUR, converted by the bank at a different rate than the booking rate
        fx = round(amt * random.uniform(0.993, 1.007), 2)
        ref = random.choice([iid, f"RECHNUNG {iid[4:]}", "PAYMENT"])
        line(paid, fx, ref, bname, [iid])
    elif r < 0.50:
        line(paid, amt, random.choice([iid, f"{iid} {bname[:10]}", iid.replace("-", ""), iid.replace("-", " ")]), bname, [iid])
    elif r < 0.60:  # typo: two digits swapped
        d = iid[4:]
        line(paid, amt, f"INV-{d[:2]}{d[3]}{d[2]}{d[4:]}", bname, [iid])
    elif r < 0.68:  # no reference at all
        line(paid, amt, f"{bname[:12]} PYMT {acct}", bname, [iid])
    elif r < 0.78:  # bank fee taken off
        line(paid, amt - random.choice([10, 15, 25]), iid, bname, [iid])
    elif r < 0.85:  # paid in two parts
        first = round(amt * random.choice([0.3, 0.5]), 2)
        line(paid, first, f"PART {iid}", bname, [iid])
        line(paid + timedelta(days=14), round(amt - first, 2), iid, bname, [iid])
    elif r < 0.95:  # one payment for several invoices, no ids on the remittance
        others = [o for o in inv_by_cust[inv["customer"]] if o["invoice_id"] not in used and o is not inv][:random.choice([1, 2])]
        group = [inv] + others
        for g in group:
            used.add(g["invoice_id"])
        latest = max(date.fromisoformat(g["issue_date"]) for g in group)
        line(latest + timedelta(days=12), sum(float(g["amount_gbp"]) for g in group),
             f"REMITTANCE {paid:%b}".upper(), bname, [g["invoice_id"] for g in group])
    else:
        continue  # still unpaid
    used.add(iid)
# lines that belong to no invoice
for d, a, name, ref in [(date(2026, 7, 31), 12.40, "BANK", "CREDIT INTEREST"),
                        (date(2026, 8, 14), 640.00, "HMRC", "VAT REPAYMENT"),
                        (date(2026, 8, 20), 1500.00, "R PATEL", "LOAN REPAY"),
                        (date(2026, 9, 2), 89.99, "OFFICEMART", "REFUND ORDER 55120")]:
    line(d, a, ref, name, [])
random.shuffle(bank)
for path, rows in (("invoices.csv", invoices), ("bank.csv", bank)):
    with open(path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=rows[0].keys())
        w.writeheader()
        w.writerows(rows)
json.dump(truth, open("truth.json", "w"), indent=1)
print(len(invoices), "invoices,", len(bank), "bank lines")
