# make_data.py: writes a SYNTHETIC bank export for one year. No real data.
import csv, random
from datetime import date, timedelta

random.seed(7)
rows = []

def add(d, desc, amt):
    # messy on purpose: dd/mm/yyyy dates, thousands separators, mixed case
    rows.append([d.strftime("%d/%m/%Y"), desc, f"{amt:,.2f}"])

start = date(2025, 1, 1)
for m in range(1, 13):
    add(date(2025, m, 25), "BACS CREDIT ACME PAYROLL REF 88213", 3150.00)
    add(date(2025, m, 1), "STANDING ORDER TO J HARRIS RENT 40-11-22 31926647", -1250.00)
    add(date(2025, m, 3), "DIRECT DEBIT OCTOPUS ENERGY 5512", -round(random.uniform(60, 140), 2))
    add(date(2025, m, 7), "NETFLIX.COM 866-579-7172", -10.99)
    add(date(2025, m, 12), "SPOTIFY P1A2B3C4 STOCKHOLM", -11.99)
    add(date(2025, m, 15), "DIRECT DEBIT PUREGYM LTD", -34.99)
    add(date(2025, m, 19), "CARD PAYMENT TO ICLOUD STORAGE APPLE.COM/BILL", -2.99)

shops = [("CARD PAYMENT TO TESCO STORES {n} LONDON", 8, 95), ("CARD PAYMENT TO SAINSBURYS S/MKT {n}", 6, 80),
         ("AMZN Mktp UK*{r}", 5, 120), ("TFL TRAVEL CH {n}", 2.8, 9), ("UBER *TRIP {r}", 7, 35),
         ("PRET A MANGER {n}", 3, 12), ("DELIVEROO {r}", 14, 40), ("SHELL {n} CROYDON", 30, 70),
         ("BOOTS {n}", 4, 30), ("CARD PAYMENT TO BLUE DOOR COFFEE", 3, 7),
         ("PAYPAL *JSMITHCRAFTS", 12, 60), ("SQ *THE GREEN LEAF", 9, 45), ("CARD PAYMENT TO MAPLE & CO", 15, 90),
         ("ZETTLE_*HARBOUR FISH", 8, 30), ("CARD PAYMENT TO NORTHSIDE HARDWARE", 6, 70),
         ("SUMUP *K NAILS STUDIO", 25, 45), ("CARD PAYMENT TO RIVERSIDE VETS", 40, 180)]
weights = [10, 8, 8, 12, 4, 6, 4, 2, 3, 5, 1, 2, 1, 1, 1, 1, 0.5]
d = start
while d.year == 2025:
    for _ in range(random.choice([1, 2, 2, 3])):
        tpl, lo, hi = random.choices(shops, weights)[0]
        desc = tpl.format(n=random.randint(1000, 9999), r="".join(random.choices("ABCDEFGHJKLMNPQRSTUVWXYZ23456789", k=6)))
        if random.random() < 0.2:
            desc = desc.title()  # some banks change case between card networks
        add(d, desc, -round(random.uniform(lo, hi), 2))
    d += timedelta(days=1)
# a few one-offs
add(date(2025, 3, 14), "FASTER PAYMENT FROM M CHEN 12345678", 40.00)
add(date(2025, 8, 2), "CARD PAYMENT TO EASYJET 4Z9K1", -186.40)
add(date(2025, 11, 20), "CARD PAYMENT TO CURRYS PC WORLD", -449.00)

random.shuffle(rows)  # exports are not always sorted
with open("bank_export.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(["Date", "Description", "Amount"])
    w.writerows(rows)
print(len(rows), "rows written")
