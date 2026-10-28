# simulate_review.py: stands in for a person filling the correct_category column in review.csv.
import csv
ANSWERS = {"BOOTS": "Personal care", "MAPLE & CO": "Eating out", "THE GREEN LEAF": "Eating out",
           "JSMITHCRAFTS": "Shopping", "M CHEN": "Transfers"}
rows = list(csv.DictReader(open("review.csv")))
for r in rows:
    r["correct_category"] = ANSWERS.get(r["merchant"], "")
with open("review.csv", "w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=rows[0].keys())
    w.writeheader()
    w.writerows(rows)
