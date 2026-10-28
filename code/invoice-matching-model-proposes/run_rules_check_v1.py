import json
from collections import Counter
from match_v1_feeband_in_stage2 import load, run_rules
inv, bank = load()
matched, left = run_rules(inv, bank)
truth = json.load(open("truth.json"))
wrong = [m for m in matched if sorted(m["invoice_ids"]) != sorted(truth[m["bank_id"]])]
print("auto matched", len(matched), "wrong vs truth", len(wrong))
for m in wrong: print(m, truth[m["bank_id"]])
print(Counter(m["fit"] for m in matched))
