# simulate_review.py: TEST ONLY. The synthetic truth plays the reviewer so the log can be checked end to end.
import json, os
from propose import decide
from match import load, run_rules

truth = json.load(open("truth.json"))
queue = [json.loads(l) for l in open("review_queue.jsonl")]
if os.path.exists("audit.jsonl"):
    os.remove("audit.jsonl")
agreed = 0
for q in queue:
    right = sorted(truth[q["bank_line"]["bank_id"]])
    if sorted(q["proposal"]) == right:
        action, agreed = "a", agreed + 1
    else:
        keys = [n for n, c in enumerate(q["candidates"], 1) if sorted(c["invoice_ids"]) == right]
        action = str(keys[0]) if keys else "r"
    decide(q, action, reviewer="simulated")
print(f"reviewer accepted {agreed} of {len(queue)} proposals; log: audit.jsonl")
inv, bank = load()
matched, _ = run_rules(inv, bank)
wrong = [m for m in matched if sorted(m["invoice_ids"]) != sorted(truth[m["bank_id"]])]
print(f"rule stages: {len(matched)} auto matches, {len(wrong)} wrong against the synthetic truth")
